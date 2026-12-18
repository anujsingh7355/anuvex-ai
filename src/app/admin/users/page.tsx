"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useApp } from "@/components/providers/AppProviders";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  preferredLanguage: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { user } = useApp();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [notice, setNotice] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = (await res.json()) as { users: AdminUserRow[] };
      setUsers(data.users);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadUsers();
    }
  }, [user, loadUsers]);

  async function updateUser(
    id: string,
    payload: { status?: "active" | "suspended"; role?: "user" | "admin" }
  ) {
    setNotice(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice(data.error || "Failed to update user.");
      return;
    }
    setNotice("User account updated and logged.");
    void loadUsers();
  }

  const filtered = users.filter(
    (u) =>
      (statusFilter === "all" || u.status === statusFilter) &&
      (u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AdminShell
      title="User & Account Management"
      subtitle="Manage account status and RBAC roles (private chats & media remain inaccessible)"
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Only account metadata (name, email, role, status, timestamps) is visible here.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-xs w-72"
            />
          </div>
          <div className="flex gap-2 text-xs">
            {(["all", "active", "suspended"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl font-medium capitalize ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white"
                    : "bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <p className="text-xs text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 rounded-xl">
            {notice}
          </p>
        )}

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium">{u.name}</td>
                  <td className="py-3 px-4 text-slate-500">{u.email}</td>
                  <td className="py-3 px-4 uppercase">{u.preferredLanguage}</td>
                  <td className="py-3 px-4 uppercase font-semibold">{u.role}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        u.status === "active"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-rose-500/15 text-rose-500"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString()
                      : "Never"}
                  </td>
                  <td className="py-3 px-4 space-x-3">
                    {u.id !== user?.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void updateUser(u.id, {
                              status:
                                u.status === "active" ? "suspended" : "active",
                            })
                          }
                          className="text-indigo-500 hover:underline font-medium"
                        >
                          {u.status === "active" ? "Suspend" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateUser(u.id, {
                              role: u.role === "admin" ? "user" : "admin",
                            })
                          }
                          className="text-amber-500 hover:underline font-medium"
                        >
                          {u.role === "admin" ? "Demote" : "Make Admin"}
                        </button>
                      </>
                    ) : (
                      <span className="text-slate-400">Current Admin</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
