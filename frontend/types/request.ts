export type Role = "Creator" | "Reviewer";

export type RequestStatus =
  | "Draft"
  | "Submitted"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface User {
  id: string;
  role: Role;
  name: string;
  title: string;
}

export interface RequestAuditEntry {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  actorId: string;
  actorRole: Role;
  timestamp: string;
  note?: string;
}

export interface RequestItem {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  decisionNote?: string;
  history: RequestAuditEntry[];
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: {
      fieldErrors?: Record<string, string[]>;
      [key: string]: unknown;
    };
  };
}
