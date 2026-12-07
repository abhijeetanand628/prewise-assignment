import type {
  ApiErrorPayload,
  RequestItem,
  RequestStatus,
  Role,
  User,
} from "../types/request";

export interface ActorIdentity {
  id: string;
  role: Role;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: Record<string, string[]> = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => null)) as
    | (T & Partial<ApiErrorPayload>)
    | null;

  if (!response.ok) {
    const err = data?.error;
    throw new ApiClientError(
      response.status,
      err?.code ?? "API_ERROR",
      err?.message ?? `Request failed with status ${response.status}.`,
      err?.details?.fieldErrors ?? {}
    );
  }

  if (!data) {
    throw new ApiClientError(
      response.status,
      "INVALID_RESPONSE",
      "Server returned an empty response."
    );
  }

  return data as T;
}

function actorHeaders(actor: ActorIdentity): HeadersInit {
  return {
    "Content-Type": "application/json",
    "x-user-id": actor.id,
    "x-user-role": actor.role,
  };
}

export const apiClient = {
  async listUsers(): Promise<User[]> {
    const res = await fetch("/api/users", { cache: "no-store" });
    const data = await parseResponse<{ users: User[] }>(res);
    return data.users;
  },

  async listRequests(
    actor: ActorIdentity,
    filters?: { status?: RequestStatus | "All"; search?: string }
  ): Promise<RequestItem[]> {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== "All") {
      params.set("status", filters.status);
    }
    if (filters?.search && filters.search.trim().length > 0) {
      params.set("search", filters.search.trim());
    }

    const qs = params.toString();
    const url = qs ? `/api/requests?${qs}` : "/api/requests";

    const res = await fetch(url, {
      method: "GET",
      headers: {
        "x-user-id": actor.id,
        "x-user-role": actor.role,
      },
      cache: "no-store",
    });

    const data = await parseResponse<{ requests: RequestItem[] }>(res);
    return data.requests;
  },

  async getRequestById(
    actor: ActorIdentity,
    id: string
  ): Promise<RequestItem> {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
      method: "GET",
      headers: {
        "x-user-id": actor.id,
        "x-user-role": actor.role,
      },
      cache: "no-store",
    });
    const data = await parseResponse<{ request: RequestItem }>(res);
    return data.request;
  },

  async createRequest(
    actor: ActorIdentity,
    payload: { title: string; description: string }
  ): Promise<RequestItem> {
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: actorHeaders(actor),
      body: JSON.stringify(payload),
    });
    const data = await parseResponse<{ request: RequestItem }>(res);
    return data.request;
  },

  async updateDraft(
    actor: ActorIdentity,
    id: string,
    payload: { title?: string; description?: string }
  ): Promise<RequestItem> {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: actorHeaders(actor),
      body: JSON.stringify(payload),
    });
    const data = await parseResponse<{ request: RequestItem }>(res);
    return data.request;
  },

  async transitionAction(
    actor: ActorIdentity,
    id: string,
    action: "submit" | "approve" | "reject" | "cancel",
    note?: string
  ): Promise<RequestItem> {
    const res = await fetch(
      `/api/requests/${encodeURIComponent(id)}/${action}`,
      {
        method: "POST",
        headers: actorHeaders(actor),
        body: JSON.stringify(note?.trim() ? { note: note.trim() } : {}),
      }
    );
    const data = await parseResponse<{ request: RequestItem }>(res);
    return data.request;
  },
};
