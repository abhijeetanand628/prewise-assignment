"use client";

import React from "react";
import {
  Ban,
  Check,
  Clock,
  Edit3,
  History,
  Lock,
  Send,
  User as UserIcon,
  X,
} from "lucide-react";
import { formatDateTime, STATUS_META } from "../lib/workflowDisplay";
import type { RequestItem, RequestStatus, Role } from "../types/request";
import type { TransitionActionType } from "./ActionConfirmModal";
import { StatusBadge } from "./StatusBadge";

interface RequestDetailPanelProps {
  request: RequestItem | null;
  role: Role;
  onEditDraft: (request: RequestItem) => void;
  onTriggerAction: (
    action: TransitionActionType,
    request: RequestItem
  ) => void;
  onCloseMobile?: () => void;
}

function WorkflowStepper({ status }: { status: RequestStatus }) {
  const terminalLabel =
    status === "Approved" || status === "Rejected" || status === "Cancelled"
      ? status
      : "Decision";

  const step1Done = true;
  const step2Active = status === "Submitted";
  const step2Done =
    status === "Approved" || status === "Rejected" || status === "Cancelled";
  const step3Done =
    status === "Approved" || status === "Rejected" || status === "Cancelled";

  const step3Color =
    status === "Approved"
      ? "bg-emerald-600 text-white border-emerald-600"
      : status === "Rejected"
        ? "bg-rose-600 text-white border-rose-600"
        : status === "Cancelled"
          ? "bg-zinc-600 text-white border-zinc-600"
          : "bg-white text-slate-400 border-slate-200";

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
      <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Workflow Progress
      </p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold ${
              step1Done
                ? status === "Draft"
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-white text-slate-400"
            }`}
          >
            {status === "Draft" ? "1" : <Check className="h-3.5 w-3.5" />}
          </span>
          <span className="text-xs font-medium text-slate-700">Draft</span>
        </div>

        <div
          className={`h-0.5 flex-1 rounded-full ${
            step2Active || step2Done ? "bg-indigo-300" : "bg-slate-200"
          }`}
        />

        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold ${
              step2Active
                ? "border-amber-500 bg-amber-500 text-white"
                : step2Done
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-400"
            }`}
          >
            {step2Done ? <Check className="h-3.5 w-3.5" /> : "2"}
          </span>
          <span className="text-xs font-medium text-slate-700">Submitted</span>
        </div>

        <div
          className={`h-0.5 flex-1 rounded-full ${
            step3Done ? "bg-slate-400" : "bg-slate-200"
          }`}
        />

        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold ${step3Color}`}
          >
            {step3Done ? <Check className="h-3.5 w-3.5" /> : "3"}
          </span>
          <span className="text-xs font-medium text-slate-700">
            {terminalLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RequestDetailPanel({
  request,
  role,
  onEditDraft,
  onTriggerAction,
  onCloseMobile,
}: RequestDetailPanelProps) {
  if (!request) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
        <div className="rounded-2xl bg-slate-100 p-3.5 text-slate-400">
          <Clock className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          Select a request to inspect
        </h3>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Click any request from the list to view full details, workflow
          history, and available role actions.
        </p>
      </div>
    );
  }

  const canCreatorEdit = role === "Creator" && request.status === "Draft";
  const canCreatorSubmit = role === "Creator" && request.status === "Draft";
  const canCreatorCancel =
    role === "Creator" &&
    (request.status === "Draft" || request.status === "Submitted");
  const canReviewerDecide =
    role === "Reviewer" && request.status === "Submitted";

  const isTerminal =
    request.status === "Approved" ||
    request.status === "Rejected" ||
    request.status === "Cancelled";

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {request.id}
            </span>
            <StatusBadge status={request.status} />
          </div>
          <h2 className="mt-2 text-base font-semibold leading-snug text-slate-900">
            {request.title}
          </h2>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close detail view"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="space-y-5 p-5">
        <WorkflowStepper status={request.status} />

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Description
          </h3>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {request.description}
          </p>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs">
          <div>
            <span className="text-slate-400">Created By</span>
            <p className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-800">
              <UserIcon className="h-3.5 w-3.5 text-slate-400" />
              {request.createdBy}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Last Updated</span>
            <p className="mt-0.5 font-medium text-slate-800">
              {formatDateTime(request.updatedAt)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Created At</span>
            <p className="mt-0.5 font-medium text-slate-800">
              {formatDateTime(request.createdAt)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Reviewed By</span>
            <p className="mt-0.5 font-medium text-slate-800">
              {request.reviewedBy ?? "Pending"}
            </p>
          </div>
        </div>

        {request.decisionNote && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Latest Transition Note
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {request.decisionNote}
            </p>
          </div>
        )}

        {/* Role Action Bar */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Available Actions ({role})
            </span>
            <span className="text-[11px] text-slate-400">
              Enforced by backend rules
            </span>
          </div>

          {canCreatorEdit ||
          canCreatorSubmit ||
          canCreatorCancel ||
          canReviewerDecide ? (
            <div className="flex flex-wrap gap-2">
              {canCreatorEdit && (
                <button
                  type="button"
                  onClick={() => onEditDraft(request)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Draft
                </button>
              )}
              {canCreatorSubmit && (
                <button
                  type="button"
                  onClick={() => onTriggerAction("submit", request)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Review
                </button>
              )}
              {canReviewerDecide && (
                <>
                  <button
                    type="button"
                    onClick={() => onTriggerAction("approve", request)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve Request
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerAction("reject", request)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject Request
                  </button>
                </>
              )}
              {canCreatorCancel && (
                <button
                  type="button"
                  onClick={() => onTriggerAction("cancel", request)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Request
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                {isTerminal
                  ? STATUS_META[request.status].description
                  : role === "Creator"
                    ? "Submitted requests can only be cancelled by a Creator or reviewed by a Reviewer."
                    : "Only Submitted requests can be approved or rejected by a Reviewer."}
              </span>
            </div>
          )}
        </div>

        {/* Audit History */}
        <div>
          <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <History className="h-3.5 w-3.5" />
            Audit History ({request.history.length})
          </div>
          <ol className="space-y-3 border-l-2 border-slate-100 pl-4">
            {[...request.history].reverse().map((entry) => (
              <li key={entry.id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500 ring-1 ring-slate-200" />
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-semibold text-slate-800">
                    {entry.fromStatus
                      ? `${entry.fromStatus} → ${entry.toStatus}`
                      : `Created as ${entry.toStatus}`}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  By <span className="font-medium">{entry.actorId}</span> (
                  {entry.actorRole})
                </p>
                {entry.note && (
                  <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                    {entry.note}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
