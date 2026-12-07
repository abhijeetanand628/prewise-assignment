import type { RequestItem, User } from "../domain/types";

export const DEMO_USERS: readonly User[] = [
  {
    id: "creator-1",
    role: "Creator",
    name: "Alex Rivera",
    title: "Product Operations",
  },
  {
    id: "reviewer-1",
    role: "Reviewer",
    name: "Morgan Chen",
    title: "Governance Reviewer",
  },
];

interface InMemoryStore {
  requests: RequestItem[];
  sequence: number;
}

const STORE_KEY = "__prewise_request_store__";

function createSeedRequests(): RequestItem[] {
  return [
    {
      id: "REQ-1001",
      title: "Production Kubernetes Cluster Upgrade (v1.31)",
      description:
        "Upgrade staging and production EKS node groups to Kubernetes v1.31 during the Sunday maintenance window with automated canary rollback checks.",
      status: "Submitted",
      createdBy: "creator-1",
      createdAt: "2026-12-06T09:15:00.000Z",
      updatedAt: "2026-12-06T10:30:00.000Z",
      history: [
        {
          id: "EVT-1",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-06T09:15:00.000Z",
          note: "Draft created",
        },
        {
          id: "EVT-2",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-06T10:30:00.000Z",
          note: "Ready for architecture and release review.",
        },
      ],
    },
    {
      id: "REQ-1002",
      title: "SOC 2 Vendor Security Access — Analytics Data Warehouse",
      description:
        "Provision read-only service principal credentials for the external compliance auditor across the anonymized telemetry dataset for Q4 verification.",
      status: "Draft",
      createdBy: "creator-1",
      createdAt: "2026-12-07T08:00:00.000Z",
      updatedAt: "2026-12-07T08:00:00.000Z",
      history: [
        {
          id: "EVT-3",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-07T08:00:00.000Z",
          note: "Draft created",
        },
      ],
    },
    {
      id: "REQ-1003",
      title: "Q1 Enterprise Cloud Spend Budget Increase (+18%)",
      description:
        "Increase monthly AWS compute allocation by $4,500/month to support dedicated GPU inference workers for the new document classification pipeline.",
      status: "Approved",
      createdBy: "creator-1",
      createdAt: "2026-12-04T11:20:00.000Z",
      updatedAt: "2026-12-05T15:45:00.000Z",
      reviewedBy: "reviewer-1",
      decisionNote: "Approved against Q1 AI infrastructure reserve budget.",
      history: [
        {
          id: "EVT-4",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-04T11:20:00.000Z",
          note: "Draft created",
        },
        {
          id: "EVT-5",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-04T14:05:00.000Z",
          note: "Attached cost projections.",
        },
        {
          id: "EVT-6",
          fromStatus: "Submitted",
          toStatus: "Approved",
          actorId: "reviewer-1",
          actorRole: "Reviewer",
          timestamp: "2026-12-05T15:45:00.000Z",
          note: "Approved against Q1 AI infrastructure reserve budget.",
        },
      ],
    },
    {
      id: "REQ-1004",
      title: "Disable Legacy OAuth Token Expiry Enforcement",
      description:
        "Temporarily extend refresh token lifetimes to 180 days for legacy mobile clients until v2.4 migration completes.",
      status: "Rejected",
      createdBy: "creator-1",
      createdAt: "2026-12-03T13:10:00.000Z",
      updatedAt: "2026-12-03T17:25:00.000Z",
      reviewedBy: "reviewer-1",
      decisionNote:
        "Violates security policy SEC-14. Implement silent token rotation in mobile v2.4 instead.",
      history: [
        {
          id: "EVT-7",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-03T13:10:00.000Z",
          note: "Draft created",
        },
        {
          id: "EVT-8",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-03T13:45:00.000Z",
        },
        {
          id: "EVT-9",
          fromStatus: "Submitted",
          toStatus: "Rejected",
          actorId: "reviewer-1",
          actorRole: "Reviewer",
          timestamp: "2026-12-03T17:25:00.000Z",
          note: "Violates security policy SEC-14. Implement silent token rotation in mobile v2.4 instead.",
        },
      ],
    },
    {
      id: "REQ-1005",
      title: "Migrate Internal Staging DNS to Route53 Private Hosted Zone",
      description:
        "Consolidate legacy internal staging subdomains into a dedicated private hosted zone before the end-of-quarter network audit.",
      status: "Cancelled",
      createdBy: "creator-1",
      createdAt: "2026-12-02T10:00:00.000Z",
      updatedAt: "2026-12-02T16:15:00.000Z",
      decisionNote: "Superseded by automated Terraform VPC module rollout.",
      history: [
        {
          id: "EVT-10",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-02T10:00:00.000Z",
          note: "Draft created",
        },
        {
          id: "EVT-11",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-02T11:30:00.000Z",
        },
        {
          id: "EVT-12",
          fromStatus: "Submitted",
          toStatus: "Cancelled",
          actorId: "creator-1",
          actorRole: "Creator",
          timestamp: "2026-12-02T16:15:00.000Z",
          note: "Superseded by automated Terraform VPC module rollout.",
        },
      ],
    },
  ];
}

function getStore(): InMemoryStore {
  const globalObj = globalThis as unknown as Record<string, InMemoryStore>;
  if (!globalObj[STORE_KEY]) {
    globalObj[STORE_KEY] = {
      requests: createSeedRequests(),
      sequence: 1005,
    };
  }
  return globalObj[STORE_KEY];
}

function cloneRequest(item: RequestItem): RequestItem {
  return {
    ...item,
    history: item.history.map((entry) => ({ ...entry })),
  };
}

export const requestRepository = {
  findAll(): RequestItem[] {
    return getStore().requests.map(cloneRequest);
  },

  findById(id: string): RequestItem | null {
    const found = getStore().requests.find((item) => item.id === id);
    return found ? cloneRequest(found) : null;
  },

  nextId(): string {
    const store = getStore();
    store.sequence += 1;
    return `REQ-${store.sequence}`;
  },

  create(item: RequestItem): RequestItem {
    const store = getStore();
    const copy = cloneRequest(item);
    store.requests.unshift(copy);
    return cloneRequest(copy);
  },

  update(updated: RequestItem): RequestItem | null {
    const store = getStore();
    const index = store.requests.findIndex((item) => item.id === updated.id);
    if (index === -1) {
      return null;
    }
    const copy = cloneRequest(updated);
    store.requests[index] = copy;
    return cloneRequest(copy);
  },

  listUsers(): User[] {
    return DEMO_USERS.map((user) => ({ ...user }));
  },

  reset(): void {
    const globalObj = globalThis as unknown as Record<string, InMemoryStore>;
    globalObj[STORE_KEY] = {
      requests: createSeedRequests(),
      sequence: 1005,
    };
  },
};
