"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { ApiClientError } from "../lib/apiClient";
import type { RequestItem } from "../types/request";

export type TransitionActionType = "submit" | "approve" | "reject" | "cancel";

interface ActionConfirmModalProps {
  isOpen: boolean;
  action: TransitionActionType | null;
  request: RequestItem | null;
  onClose: () => void;
  onConfirm: (note?: string) => Promise<void>;
}

const ACTION_CONFIG: Record<
  TransitionActionType,
  {
    title: string;
    subtitle: string;
    confirmLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    buttonClass: string;
  }
> = {
  submit: {
    title: "Submit Request for Review",
    subtitle:
      "Moves the request from Draft to Submitted. Once submitted, Reviewers can approve or reject it.",
    confirmLabel: "Submit Request",
    noteLabel: "Submission Note (optional)",
    notePlaceholder: "Add context or priority notes for the reviewer...",
    buttonClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
  },
  approve: {
    title: "Approve Request",
    subtitle:
      "Moves the request to Approved. Approved requests are finalized and cannot be cancelled.",
    confirmLabel: "Confirm Approval",
    noteLabel: "Approval Note (optional)",
    notePlaceholder: "Document conditions or confirmation notes...",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  reject: {
    title: "Reject Request",
    subtitle:
      "Moves the request to Rejected. This finalizes the review decision.",
    confirmLabel: "Confirm Rejection",
    noteLabel: "Rejection Reason (optional)",
    notePlaceholder: "Explain why this request is being rejected...",
    buttonClass: "bg-rose-600 hover:bg-rose-700 text-white",
  },
  cancel: {
    title: "Cancel Request",
    subtitle:
      "Withdraws this request and moves it to Cancelled. Only unapproved requests can be cancelled.",
    confirmLabel: "Cancel Request",
    noteLabel: "Cancellation Reason (optional)",
    notePlaceholder: "Explain why this request is no longer needed...",
    buttonClass: "bg-slate-800 hover:bg-slate-900 text-white",
  },
};

export function ActionConfirmModal({
  isOpen,
  action,
  request,
  onClose,
  onConfirm,
}: ActionConfirmModalProps) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNote("");
    setErrorMessage(null);
  }, [isOpen, action, request?.id]);

  if (!isOpen || !action || !request) return null;

  const config = ACTION_CONFIG[action];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      await onConfirm(note);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Action failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="action-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {config.title}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700">
                {request.id}
              </span>{" "}
              — {request.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <p className="text-xs leading-relaxed text-slate-600">
            {config.subtitle}
          </p>

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="transition-note"
              className="block text-xs font-semibold text-slate-700"
            >
              {config.noteLabel}
            </label>
            <textarea
              id="transition-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={config.notePlaceholder}
              disabled={submitting}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-60 ${config.buttonClass}`}
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {config.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
