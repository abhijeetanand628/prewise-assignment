"use client";

import React from "react";
import { PenTool, ShieldCheck } from "lucide-react";
import type { Role, User } from "../types/request";

interface RoleSwitcherProps {
  users: User[];
  activeUser: User;
  onSelectUser: (user: User) => void;
}

export function RoleSwitcher({
  users,
  activeUser,
  onSelectUser,
}: RoleSwitcherProps) {
  const getRoleIcon = (role: Role) =>
    role === "Creator" ? (
      <PenTool className="h-3.5 w-3.5" />
    ) : (
      <ShieldCheck className="h-3.5 w-3.5" />
    );

  return (
    <div
      className="inline-flex items-center rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/80"
      role="group"
      aria-label="Switch demo role"
    >
      {users.map((user) => {
        const isActive = user.id === activeUser.id;
        return (
          <button
            key={user.id}
            type="button"
            onClick={() => onSelectUser(user)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? user.role === "Creator"
                  ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200"
                  : "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {getRoleIcon(user.role)}
            <span>{user.role}</span>
            <span className="hidden sm:inline text-[11px] font-normal text-slate-400">
              ({user.name.split(" ")[0]})
            </span>
          </button>
        );
      })}
    </div>
  );
}
