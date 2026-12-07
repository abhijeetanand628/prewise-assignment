import { NextRequest, NextResponse } from "next/server";
import type { ActorContext, RequestStatus } from "../domain/types";
import {
  toErrorResponse,
  unauthorizedError,
  validationError,
} from "../errors/httpErrors";
import { requestService } from "../services/requestService";
import {
  ActorHeadersSchema,
  CreateRequestSchema,
  ListRequestsQuerySchema,
  RequestIdSchema,
  StatusTransitionPayloadSchema,
  TransitionNoteSchema,
  UpdateDraftSchema,
} from "../validation/requestSchemas";

function extractRequiredActor(req: NextRequest): ActorContext {
  const userId = req.headers.get("x-user-id");
  const userRole = req.headers.get("x-user-role");

  if (!userId || !userRole) {
    throw unauthorizedError(
      "Authentication headers 'x-user-id' and 'x-user-role' are required."
    );
  }

  return ActorHeadersSchema.parse({
    id: userId,
    role: userRole,
  });
}

function extractOptionalActor(req: NextRequest): ActorContext | null {
  const userId = req.headers.get("x-user-id");
  const userRole = req.headers.get("x-user-role");

  if (!userId && !userRole) {
    return null;
  }

  if (!userId || !userRole) {
    throw unauthorizedError(
      "Both 'x-user-id' and 'x-user-role' headers must be provided together."
    );
  }

  return ActorHeadersSchema.parse({
    id: userId,
    role: userRole,
  });
}

async function parseJsonBody(req: NextRequest): Promise<unknown> {
  const rawText = await req.text();
  if (!rawText.trim()) {
    return {};
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw validationError("Request body must be valid JSON.");
  }
}

async function parseRequiredJsonBody(req: NextRequest): Promise<unknown> {
  const rawText = await req.text();
  if (!rawText.trim()) {
    throw validationError("Request body is required and must be valid JSON.");
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw validationError("Request body must be valid JSON.");
  }
}

export const requestController = {
  async listUsers() {
    try {
      const users = requestService.listUsers();
      return NextResponse.json({ users }, { status: 200 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async listRequests(req: NextRequest) {
    try {
      const actor = extractOptionalActor(req);
      const { searchParams } = new URL(req.url);
      const query = ListRequestsQuerySchema.parse({
        status: searchParams.get("status") ?? undefined,
        search: searchParams.get("search") ?? undefined,
      });

      const requests = requestService.listRequests(actor, query);
      return NextResponse.json(
        {
          requests,
          total: requests.length,
        },
        { status: 200 }
      );
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async getRequestById(req: NextRequest, rawId: string) {
    try {
      const actor = extractOptionalActor(req);
      const id = RequestIdSchema.parse(rawId);
      const request = requestService.getRequestById(actor, id);
      return NextResponse.json({ request }, { status: 200 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async createRequest(req: NextRequest) {
    try {
      const actor = extractRequiredActor(req);
      const body = await parseRequiredJsonBody(req);
      const payload = CreateRequestSchema.parse(body);

      const created = requestService.createRequest(actor, payload);
      return NextResponse.json({ request: created }, { status: 201 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async updateDraftRequest(req: NextRequest, rawId: string) {
    try {
      const actor = extractRequiredActor(req);
      const id = RequestIdSchema.parse(rawId);
      const body = await parseRequiredJsonBody(req);
      const payload = UpdateDraftSchema.parse(body);

      const updated = requestService.updateDraftRequest(actor, id, payload);
      return NextResponse.json({ request: updated }, { status: 200 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async transitionByAction(
    req: NextRequest,
    rawId: string,
    targetStatus: RequestStatus
  ) {
    try {
      const actor = extractRequiredActor(req);
      const id = RequestIdSchema.parse(rawId);
      const body = await parseJsonBody(req);
      const { note } = TransitionNoteSchema.parse(body);

      const updated = requestService.transitionRequest(
        actor,
        id,
        targetStatus,
        note
      );
      return NextResponse.json({ request: updated }, { status: 200 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },

  async transitionGeneric(req: NextRequest, rawId: string) {
    try {
      const actor = extractRequiredActor(req);
      const id = RequestIdSchema.parse(rawId);
      const body = await parseRequiredJsonBody(req);
      const { targetStatus, note } = StatusTransitionPayloadSchema.parse(body);

      const updated = requestService.transitionRequest(
        actor,
        id,
        targetStatus,
        note
      );
      return NextResponse.json({ request: updated }, { status: 200 });
    } catch (error) {
      return toErrorResponse(error);
    }
  },
};
