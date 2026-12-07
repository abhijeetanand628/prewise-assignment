"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  FileEdit,
  Layers,
  XCircle,
} from "lucide-react";
import type { RequestItem, RequestStatus, Role } from "../types/request";

interface StatsCardsProps {
  requests: RequestItem[];
  role: Role;
  activeFilter: RequestStatus | "All";
  onSelectFilter: (status: RequestStatus | "All") => void;
}

export function StatsCards({
  requests,
  role,
  activeFilter,
  onSelectFilter,
}: StatsCardsProps) {
  const counts = {
    All: requests.length,
    Draft: requests.filter((r) => r.status === "Draft").length,
    Submitted: requests.filter((r) => r.status === "Submitted").length,
    Approved: requests.filter((r) => r.status === "Approved").length,
    Rejected: requests.filter((r) => r.status === "Rejected").length,
    Cancelled: requests.filter((r) => r.status === "Cancelled").length,
  };

  const cards: Array<{
    key: RequestStatus | "All";
    label: string;
    value: number;
    icon: React.ReactNode;
    accent: string;
  }> =
    role === "Creator"
      ? [
          {
            key: "All",
            label: "All Requests",
            value: counts.All,
            icon: <Layers className="h-4 w-4 text-slate-600" />,
            accent: "border-slate-200",
          },
          {
            key: "Draft",
            label: "Drafts",
            value: counts.Draft,
            icon: <FileEdit className="h-4 w-4 text-slate-600" />,
            accent: "border-slate-200",
          },
          {
            key: "Submitted",
            label: "In Review",
            value: counts.Submitted,
            icon: <Clock className="h-4 w-4 text-amber-600" />,
            accent: "border-amber-200",
          },
          {
            key: "Approved",
            label: "Approved",
            value: counts.Approved,
            icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
            accent: "border-emerald-200",
          },
          {
            key: "Rejected",
            label: "Rejected",
            value: counts.Rejected,
            icon: <XCircle className="h-4 w-4 text-rose-600" />,
            accent: "border-rose-200",
          },
        ]
      : [
          {
            key: "All",
            label: "Review Scope",
            value: counts.All,
            icon: <Layers className="h-4 w-4 text-slate-600" />,
            accent: "border-slate-200",
          },
          {
            key: "Submitted",
            label: "Awaiting Decision",
            value: counts.Submitted,
            icon: <Clock className="h-4 w-4 text-amber-600" />,
            accent: "border-amber-200",
          },
          {
            key: "Approved",
            label: "Approved",
            value: counts.Approved,
            icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
            accent: "border-emerald-200",
          },
          {
            key: "Rejected",
            label: "Rejected",
            value: counts.Rejected,
            icon: <XCircle className="h-4 w-4 text-rose-600" />,
            accent: "border-rose-200",
          },
          {
            key: "Cancelled",
            label: "Cancelled",
            value: counts.Cancelled,
            icon: <XCircle className="h-4 w-4 text-zinc-500" />,
            accent: "border-zinc-200",
          },
        ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const selected = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            className={`group flex flex-col justify-between rounded-xl border bg-white p-4 text-left transition-all cursor-pointer ${
              selected
                ? "border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm"
                : `${card.accent} hover:border-slate-300 hover:shadow-xs`
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                {card.label}
              </span>
              <span className="rounded-lg bg-slate-50 p-1.5 group-hover:bg-slate-100 transition-colors">
                {card.icon}
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </span>
              {selected && (
                <span className="text-[11px] font-medium text-indigo-600">
                  Filtered
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
