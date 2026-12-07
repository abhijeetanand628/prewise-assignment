import React from "react";
import type { RequestStatus } from "../types/request";
import { STATUS_META } from "../lib/workflowDisplay";

interface StatusBadgeProps {
  status: RequestStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-xs gap-1.5"
      : "px-2.5 py-1 text-xs font-medium gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium whitespace-nowrap ${meta.badgeClass} ${sizeClasses}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
