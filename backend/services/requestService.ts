import type {
  ActorContext,
  RequestItem,
  RequestStatus,
  User,
} from "../domain/types";
import { validateStatusTransition } from "../domain/workflow";
import {
  forbiddenError,
  invalidTransitionError,
  notFoundError,
} from "../errors/httpErrors";
import { requestRepository } from "../repositories/requestRepository";

export interface ListRequestsFilter {
  status?: RequestStatus;
  search?: string;
}

export interface CreateRequestInput {
  title: string;
  description: string;
}

export interface UpdateDraftInput {
  title?: string;
  description?: string;
}

export const requestService = {
  listUsers(): User[] {
    return requestRepository.listUsers();
  },

  listRequests(
    actor: ActorContext | null,
    filter: ListRequestsFilter = {}
  ): RequestItem[] {
    let items = requestRepository.findAll();

    // Reviewers only review submitted/finalized requests, never Creator drafts.
    if (actor?.role === "Reviewer") {
      items = items.filter((item) => item.status !== "Draft");
    }

    if (filter.status) {
      items = items.filter((item) => item.status === filter.status);
    }

    if (filter.search) {
      const term = filter.search.toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          item.description.toLowerCase().includes(term) ||
          item.id.toLowerCase().includes(term)
      );
    }

    return items.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  getRequestById(actor: ActorContext | null, id: string): RequestItem {
    const existing = requestRepository.findById(id);
    if (!existing) {
      throw notFoundError(`Request '${id}' was not found.`);
    }

    if (actor?.role === "Reviewer" && existing.status === "Draft") {
      throw forbiddenError(
        "Reviewers cannot access Draft requests before they are submitted."
      );
    }

    return existing;
  },

  createRequest(actor: ActorContext, input: CreateRequestInput): RequestItem {
    if (actor.role !== "Creator") {
      throw forbiddenError(
        `Role '${actor.role}' is not authorized to create requests. Only Creators can create requests.`
      );
    }

    const now = new Date().toISOString();
    const id = requestRepository.nextId();

    const newRequest: RequestItem = {
      id,
      title: input.title,
      description: input.description,
      status: "Draft",
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          id: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fromStatus: null,
          toStatus: "Draft",
          actorId: actor.id,
          actorRole: actor.role,
          timestamp: now,
          note: "Draft created",
        },
      ],
    };

    return requestRepository.create(newRequest);
  },

  updateDraftRequest(
    actor: ActorContext,
    id: string,
    input: UpdateDraftInput
  ): RequestItem {
    if (actor.role !== "Creator") {
      throw forbiddenError(
        `Role '${actor.role}' is not authorized to edit requests. Only Creators can edit drafts.`
      );
    }

    const existing = requestRepository.findById(id);
    if (!existing) {
      throw notFoundError(`Request '${id}' was not found.`);
    }

    if (existing.status !== "Draft") {
      throw invalidTransitionError(
        `Only 'Draft' requests can be edited. Current status is '${existing.status}'.`
      );
    }

    const now = new Date().toISOString();
    const updated: RequestItem = {
      ...existing,
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      updatedAt: now,
    };

    const saved = requestRepository.update(updated);
    if (!saved) {
      throw notFoundError(`Request '${id}' was not found.`);
    }
    return saved;
  },

  transitionRequest(
    actor: ActorContext,
    id: string,
    targetStatus: RequestStatus,
    note?: string
  ): RequestItem {
    const existing = requestRepository.findById(id);
    if (!existing) {
      throw notFoundError(`Request '${id}' was not found.`);
    }

    validateStatusTransition({
      currentStatus: existing.status,
      targetStatus,
      actorRole: actor.role,
    });

    const now = new Date().toISOString();
    const cleanNote = note && note.length > 0 ? note : undefined;

    const updated: RequestItem = {
      ...existing,
      status: targetStatus,
      updatedAt: now,
      ...(targetStatus === "Approved" || targetStatus === "Rejected"
        ? { reviewedBy: actor.id }
        : {}),
      ...(cleanNote ? { decisionNote: cleanNote } : {}),
      history: [
        ...existing.history,
        {
          id: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fromStatus: existing.status,
          toStatus: targetStatus,
          actorId: actor.id,
          actorRole: actor.role,
          timestamp: now,
          ...(cleanNote ? { note: cleanNote } : {}),
        },
      ],
    };

    const saved = requestRepository.update(updated);
    if (!saved) {
      throw notFoundError(`Request '${id}' was not found.`);
    }
    return saved;
  },
};
