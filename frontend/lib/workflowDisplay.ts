import type { RequestStatus } from "../types/request";

export interface StatusStyleMeta {
  label: string;
  badgeClass: string;
  dotClass: string;
  description: string;
}

export const STATUS_META: Record<RequestStatus, StatusStyleMeta> = {
  Draft: {
    label: "Draft",
    badgeClass:
      "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
    dotClass: "bg-slate-500",
    description: "Prepared by Creator, not yet submitted for review.",
  },
  Submitted: {
    label: "Submitted",
    badgeClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    dotClass: "bg-amber-500",
    description: "In review queue awaiting Reviewer decision.",
  },
  Approved: {
    label: "Approved",
    badgeClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-500",
    description: "Approved by Reviewer. Finalized and locked.",
  },
  Rejected: {
    label: "Rejected",
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-500",
    description: "Rejected by Reviewer. Finalized.",
  },
  Cancelled: {
    label: "Cancelled",
    badgeClass:
      "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200",
    dotClass: "bg-zinc-400",
    description: "Cancelled by Creator prior to approval.",
  },
};

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}
