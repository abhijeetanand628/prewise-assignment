"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Check,
  FilePlus2,
  Inbox,
  Layers,
  PenTool,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { apiClient, ApiClientError } from "../lib/apiClient";
import { formatRelativeDate } from "../lib/workflowDisplay";
import type { RequestItem, RequestStatus, User } from "../types/request";
import {
  ActionConfirmModal,
  type TransitionActionType,
} from "./ActionConfirmModal";
import { RequestDetailPanel } from "./RequestDetailPanel";
import { RequestFormModal } from "./RequestFormModal";
import { RoleSwitcher } from "./RoleSwitcher";
import { StatsCards } from "./StatsCards";
import { StatusBadge } from "./StatusBadge";
import { ToastContainer, type ToastMessage } from "./ToastContainer";

const FALLBACK_USERS: User[] = [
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

export function RequestDashboard() {
  const [users, setUsers] = useState<User[]>(FALLBACK_USERS);
  const [activeUser, setActiveUser] = useState<User>(FALLBACK_USERS[0]!);

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<RequestStatus | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    target?: RequestItem | null;
  }>({ isOpen: false, mode: "create", target: null });

  const [actionModalState, setActionModalState] = useState<{
    isOpen: boolean;
    action: TransitionActionType | null;
    target: RequestItem | null;
  }>({ isOpen: false, action: null, target: null });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: "success" | "error", title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    let mounted = true;
    apiClient
      .listUsers()
      .then((fetchedUsers) => {
        if (mounted && fetchedUsers.length > 0) {
          setUsers(fetchedUsers);
          setActiveUser((prev) => {
            const match = fetchedUsers.find((u) => u.id === prev.id);
            return match ?? fetchedUsers[0]!;
          });
        }
      })
      .catch(() => {
        // Fallback users remain usable if /api/users temporarily fails
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadRequests = useCallback(
    async (user: User, isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setFetchError(null);

      try {
        const items = await apiClient.listRequests({
          id: user.id,
          role: user.role,
        });
        setRequests(items);
        setSelectedId((prevSelected) => {
          if (prevSelected && items.some((item) => item.id === prevSelected)) {
            return prevSelected;
          }
          return items[0]?.id ?? null;
        });
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : "Unable to load requests from the server.";
        setFetchError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadRequests(activeUser);
  }, [activeUser, loadRequests]);

  const handleRoleSwitch = (user: User) => {
    if (user.id === activeUser.id) return;
    setActiveUser(user);
    setMobileDetailOpen(false);
    if (user.role === "Reviewer" && statusFilter === "Draft") {
      setStatusFilter("Submitted");
    } else if (user.role === "Reviewer" && statusFilter === "All") {
      setStatusFilter("All");
    } else {
      setStatusFilter("All");
    }
    pushToast(
      "success",
      `Switched to ${user.role} mode`,
      `Acting as ${user.name} (${user.id})`
    );
  };

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return requests.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      if (query.length > 0) {
        return (
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.id.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const selectedRequest = useMemo(() => {
    if (!selectedId) return null;
    return requests.find((item) => item.id === selectedId) ?? null;
  }, [requests, selectedId]);

  const statusTabs: Array<RequestStatus | "All"> =
    activeUser.role === "Creator"
      ? ["All", "Draft", "Submitted", "Approved", "Rejected", "Cancelled"]
      : ["All", "Submitted", "Approved", "Rejected", "Cancelled"];

  const handleSaveForm = async (payload: {
    title: string;
    description: string;
  }) => {
    const actor = { id: activeUser.id, role: activeUser.role };
    if (formModalState.mode === "edit" && formModalState.target) {
      const updated = await apiClient.updateDraft(
        actor,
        formModalState.target.id,
        payload
      );
      setRequests((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSelectedId(updated.id);
      pushToast(
        "success",
        "Draft updated",
        `${updated.id} saved with your latest changes.`
      );
    } else {
      const created = await apiClient.createRequest(actor, payload);
      setRequests((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setStatusFilter("All");
      pushToast(
        "success",
        "Draft request created",
        `${created.id} created in Draft status.`
      );
    }
  };

  const handleConfirmAction = async (note?: string) => {
    const { action, target } = actionModalState;
    if (!action || !target) return;

    const actor = { id: activeUser.id, role: activeUser.role };
    const updated = await apiClient.transitionAction(
      actor,
      target.id,
      action,
      note
    );

    setRequests((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedId(updated.id);

    const labelMap: Record<TransitionActionType, string> = {
      submit: "Request submitted for review",
      approve: "Request approved",
      reject: "Request rejected",
      cancel: "Request cancelled",
    };

    pushToast(
      "success",
      labelMap[action],
      `${updated.id} is now ${updated.status}.`
    );
  };

  const openActionModal = (
    action: TransitionActionType,
    request: RequestItem
  ) => {
    setActionModalState({ isOpen: true, action, target: request });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  Prewise Flow
                </h1>
                <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 sm:inline-block">
                  Workflow Engine
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Role-enforced request lifecycle & approval portal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <RoleSwitcher
              users={users}
              activeUser={activeUser}
              onSelectUser={handleRoleSwitch}
            />

            <button
              type="button"
              onClick={() => loadRequests(activeUser, true)}
              disabled={refreshing || loading}
              title="Refresh requests"
              aria-label="Refresh requests"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>

            {activeUser.role === "Creator" && (
              <button
                type="button"
                onClick={() =>
                  setFormModalState({
                    isOpen: true,
                    mode: "create",
                    target: null,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>New Draft Request</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Role Experience Banner */}
        <section
          className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
            activeUser.role === "Creator"
              ? "border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-white"
              : "border-emerald-200/80 bg-gradient-to-r from-emerald-50/80 via-white to-white"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                activeUser.role === "Creator"
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {activeUser.role === "Creator" ? (
                <PenTool className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  {activeUser.role === "Creator"
                    ? "Creator Workspace"
                    : "Reviewer Decision Queue"}
                </h2>
                <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                  {activeUser.name} · {activeUser.id}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {activeUser.role === "Creator"
                  ? "Create and edit Draft requests, submit drafts for review, or cancel requests before approval."
                  : "Inspect Submitted requests and approve or reject them. Drafts remain private to Creators."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-slate-500">
            <span className="rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200">
              Workflow: Draft → Submitted → Approved / Rejected / Cancelled
            </span>
          </div>
        </section>

        {/* Stats Row */}
        <StatsCards
          requests={requests}
          role={activeUser.role}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const isSelected = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, title, or description..."
              aria-label="Search requests"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
        </div>

        {/* Fetch Error State */}
        {fetchError && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">
                  Could not retrieve requests
                </p>
                <p className="text-xs text-rose-700">{fetchError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadRequests(activeUser, true)}
              className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Master-Detail Content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Request List */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Requests ({filteredRequests.length})
                </h3>
                {(statusFilter !== "All" || searchQuery.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("All");
                      setSearchQuery("");
                    }}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              {loading ? (
                <div className="divide-y divide-slate-100 p-4">
                  {[1, 2, 3, 4].map((skeleton) => (
                    <div key={skeleton} className="space-y-2.5 py-4">
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                        <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
                      </div>
                      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <div className="rounded-2xl bg-slate-100 p-3.5 text-slate-400">
                    <Inbox className="h-7 w-7" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    No matching requests found
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    {searchQuery || statusFilter !== "All"
                      ? "Try adjusting your status filter or search query."
                      : activeUser.role === "Creator"
                        ? "Get started by creating a new draft request."
                        : "There are currently no submitted or reviewed requests in the queue."}
                  </p>
                  {activeUser.role === "Creator" &&
                    statusFilter === "All" &&
                    !searchQuery && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormModalState({
                            isOpen: true,
                            mode: "create",
                            target: null,
                          })
                        }
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        <FilePlus2 className="h-4 w-4" />
                        Create First Draft
                      </button>
                    )}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredRequests.map((item) => {
                    const isSelected = item.id === selectedRequest?.id;
                    const showCreatorSubmit =
                      activeUser.role === "Creator" && item.status === "Draft";
                    const showCreatorCancel =
                      activeUser.role === "Creator" &&
                      (item.status === "Draft" || item.status === "Submitted");
                    const showReviewerActions =
                      activeUser.role === "Reviewer" &&
                      item.status === "Submitted";

                    return (
                      <li
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          setMobileDetailOpen(true);
                        }}
                        className={`group cursor-pointer px-5 py-4 transition-colors ${
                          isSelected
                            ? "bg-indigo-50/50 ring-1 ring-inset ring-indigo-200/70"
                            : "hover:bg-slate-50/80"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-slate-500">
                                {item.id}
                              </span>
                              <StatusBadge status={item.status} size="sm" />
                              <span className="text-[11px] text-slate-400">
                                Updated {formatRelativeDate(item.updatedAt)}
                              </span>
                            </div>
                            <h4 className="mt-1.5 truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                              {item.title}
                            </h4>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {/* Quick inline actions */}
                        {(showCreatorSubmit ||
                          showCreatorCancel ||
                          showReviewerActions) && (
                          <div
                            className="mt-3 flex flex-wrap items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {showCreatorSubmit && (
                              <button
                                type="button"
                                onClick={() => openActionModal("submit", item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                              >
                                <Send className="h-3 w-3" />
                                Submit
                              </button>
                            )}
                            {showCreatorCancel && (
                              <button
                                type="button"
                                onClick={() => openActionModal("cancel", item)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              >
                                <Ban className="h-3 w-3" />
                                Cancel
                              </button>
                            )}
                            {showReviewerActions && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openActionModal("approve", item)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  <Check className="h-3 w-3" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openActionModal("reject", item)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Desktop Detail Panel */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24">
              <RequestDetailPanel
                request={selectedRequest}
                role={activeUser.role}
                onEditDraft={(req) =>
                  setFormModalState({
                    isOpen: true,
                    mode: "edit",
                    target: req,
                  })
                }
                onTriggerAction={openActionModal}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Detail Drawer */}
      {mobileDetailOpen && selectedRequest && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl sm:rounded-2xl">
            <RequestDetailPanel
              request={selectedRequest}
              role={activeUser.role}
              onEditDraft={(req) => {
                setMobileDetailOpen(false);
                setFormModalState({
                  isOpen: true,
                  mode: "edit",
                  target: req,
                });
              }}
              onTriggerAction={(action, req) => {
                setMobileDetailOpen(false);
                openActionModal(action, req);
              }}
              onCloseMobile={() => setMobileDetailOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Create / Edit Draft Modal */}
      <RequestFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        initialRequest={formModalState.target}
        onClose={() =>
          setFormModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onSubmit={handleSaveForm}
      />

      {/* Transition Action Confirm Modal */}
      <ActionConfirmModal
        isOpen={actionModalState.isOpen}
        action={actionModalState.action}
        request={actionModalState.target}
        onClose={() =>
          setActionModalState({ isOpen: false, action: null, target: null })
        }
        onConfirm={handleConfirmAction}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
