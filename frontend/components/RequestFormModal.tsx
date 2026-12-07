"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { ApiClientError } from "../lib/apiClient";
import type { RequestItem } from "../types/request";

interface RequestFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  initialRequest?: RequestItem | null;
  onClose: () => void;
  onSubmit: (payload: { title: string; description: string }) => Promise<void>;
}

export function RequestFormModal({
  isOpen,
  mode,
  initialRequest,
  onClose,
  onSubmit,
}: RequestFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === "edit" && initialRequest) {
      setTitle(initialRequest.title);
      setDescription(initialRequest.description);
    } else {
      setTitle("");
      setDescription("");
    }
    setErrorMessage(null);
    setFieldErrors({});
  }, [isOpen, mode, initialRequest]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      await onSubmit({ title, description });
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Failed to save request.");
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
      aria-labelledby="request-form-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="request-form-title"
              className="text-base font-semibold text-slate-900"
            >
              {mode === "create" ? "Create Draft Request" : "Edit Draft Request"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {mode === "create"
                ? "New requests start in Draft status so you can refine details before submission."
                : `Editing ${initialRequest?.id ?? "draft"} prior to submission.`}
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="req-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Request Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="req-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Provision Production Read-Replica Database"
              disabled={submitting}
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                fieldErrors.title
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15"
              }`}
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              {fieldErrors.title ? (
                <span className="text-rose-600">{fieldErrors.title[0]}</span>
              ) : (
                <span className="text-slate-400">Minimum 3 characters</span>
              )}
              <span className="text-slate-400">{title.trim().length}/120</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="req-description"
              className="block text-xs font-semibold text-slate-700"
            >
              Description & Justification{" "}
              <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="req-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide scope, business justification, timeline, and impact details for reviewers..."
              disabled={submitting}
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                fieldErrors.description
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15"
              }`}
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              {fieldErrors.description ? (
                <span className="text-rose-600">
                  {fieldErrors.description[0]}
                </span>
              ) : (
                <span className="text-slate-400">Minimum 10 characters</span>
              )}
              <span className="text-slate-400">
                {description.trim().length}/2000
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {mode === "create" ? "Save as Draft" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
