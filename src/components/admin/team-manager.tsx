"use client";

import { useState, useTransition } from "react";
import {
  Check,
  Clock,
  Crown,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  approveAdminUserAction,
  declineAdminUserAction,
  deleteAdminUserAction,
  updateAdminRoleAction,
} from "@/actions/admin-users";
import type { AdminPermission, AdminUser } from "@/db/schema";
import {
  ALL_ADMIN_PERMISSIONS,
  PERMISSION_META,
  ROLE_PRESETS,
} from "@/lib/admin-roles";

function UserAvatar({
  name,
  email,
  avatarUrl,
}: {
  name: string;
  email: string;
  avatarUrl: string;
}) {
  const initials = (name || email).slice(0, 2).toUpperCase();
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || email}
        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-black/10"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#583E74] text-xs font-semibold text-white">
      {initials}
    </span>
  );
}

function formatShortDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RoleEditorForm({
  user,
  mode,
  onDone,
}: {
  user: AdminUser;
  mode: "approve" | "edit";
  onDone?: () => void;
}) {
  const initialPermissions: AdminPermission[] =
    user.permissions && user.permissions.length > 0
      ? user.permissions
      : ROLE_PRESETS[1].permissions;
  const initialRoleLabel =
    user.status === "approved" && user.roleLabel
      ? user.roleLabel
      : ROLE_PRESETS[1].label;

  const [roleLabel, setRoleLabel] = useState(initialRoleLabel);
  const [selected, setSelected] = useState<AdminPermission[]>(initialPermissions);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function applyPreset(preset: (typeof ROLE_PRESETS)[number]) {
    setRoleLabel(preset.label);
    setSelected([...preset.permissions]);
    setError(null);
  }

  function togglePermission(perm: AdminPermission) {
    setError(null);
    setSelected((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  function handleSave() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const action =
        mode === "approve" ? approveAdminUserAction : updateAdminRoleAction;
      const res = await action(user.id, roleLabel, selected);
      if (res.ok) {
        setSaved(true);
        onDone?.();
      } else {
        setError(res.error ?? "Unable to save role.");
      }
    });
  }

  function handleDecline() {
    setError(null);
    startTransition(async () => {
      const res = await declineAdminUserAction(user.id);
      if (!res.ok) {
        setError(res.error ?? "Unable to decline request.");
      } else {
        onDone?.();
      }
    });
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#b5a4c8]/35 bg-[#FAF8FC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#645975]">
          Assign Role Preset
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ROLE_PRESETS.map((preset) => {
            const active = roleLabel === preset.label;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#583E74] text-white"
                    : "border border-[#b5a4c8]/45 bg-white text-[#645975] hover:text-[#191421]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3">
        <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
          Role Title
        </label>
        <input
          type="text"
          value={roleLabel}
          onChange={(e) => setRoleLabel(e.target.value)}
          placeholder="e.g. Order Desk"
          className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none sm:max-w-xs"
        />
      </div>

      <div className="mt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
          Allowed Admin Sections
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {ALL_ADMIN_PERMISSIONS.map((perm) => {
            const checked = selected.includes(perm);
            const meta = PERMISSION_META[perm];
            return (
              <label
                key={perm}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                  checked
                    ? "border-[#583E74]/50 bg-white"
                    : "border-[#b5a4c8]/25 bg-white/60 opacity-80"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePermission(perm)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#583E74]"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#191421]">
                    {meta.label}
                  </p>
                  <p className="text-[11px] leading-snug text-[#645975]">
                    {meta.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {error ? (
        <p className="mt-3 text-xs font-medium text-red-600">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {mode === "approve" ? (
          <button
            type="button"
            disabled={isPending}
            onClick={handleDecline}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Decline
          </button>
        ) : onDone ? (
          <button
            type="button"
            disabled={isPending}
            onClick={onDone}
            className="rounded-xl border border-[#b5a4c8]/40 bg-white px-3.5 py-2 text-xs font-medium text-[#645975] hover:text-[#191421]"
          >
            Cancel
          </button>
        ) : null}

        <button
          type="button"
          disabled={isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-2 text-xs font-semibold text-white hover:bg-[#462F5E] disabled:opacity-60"
        >
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </>
          ) : mode === "approve" ? (
            <>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isPending ? "Approving..." : "Approve & Grant Role"}
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {isPending ? "Saving..." : "Save Permissions"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function ApprovedMemberRow({ user }: { user: AdminUser }) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleRevoke() {
    if (
      !window.confirm(
        `Revoke admin access for ${user.name || user.email}? They will be moved to Declined.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await declineAdminUserAction(user.id);
    });
  }

  return (
    <div className="py-4 first:pt-1 last:pb-1">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <UserAvatar
            name={user.name}
            email={user.email}
            avatarUrl={user.avatarUrl}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-[#191421]">
                {user.name || user.email}
              </p>
              {user.isSuperAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#583E74] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  <Crown className="h-3 w-3" aria-hidden="true" />
                  Super Admin
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#F4F1F8] px-2.5 py-0.5 text-[10px] font-semibold text-[#583E74]">
                  {user.roleLabel || "Admin"}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[#645975]">
              {user.email}
              {user.lastLoginAt
                ? ` · Last active ${formatShortDate(user.lastLoginAt)}`
                : ""}
            </p>
            {!user.isSuperAdmin && user.permissions.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {user.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md bg-[#FAF8FC] px-2 py-0.5 text-[10px] font-medium text-[#645975] ring-1 ring-[#b5a4c8]/30"
                  >
                    {PERMISSION_META[perm]?.label ?? perm}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {user.isSuperAdmin ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#645975]">
            <Shield className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            Protected Owner
          </span>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {editing ? "Close" : "Edit Role"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleRevoke}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
              Revoke
            </button>
          </div>
        )}
      </div>

      {editing && !user.isSuperAdmin ? (
        <RoleEditorForm
          user={user}
          mode="edit"
          onDone={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}

function DeclinedMemberRow({ user }: { user: AdminUser }) {
  const [approving, setApproving] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!window.confirm(`Remove ${user.email} from the access history?`)) {
      return;
    }
    startTransition(async () => {
      await deleteAdminUserAction(user.id);
    });
  }

  return (
    <div className="py-3.5 first:pt-1 last:pb-1">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <UserAvatar
            name={user.name}
            email={user.email}
            avatarUrl={user.avatarUrl}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium text-[#191421]">
                {user.name || user.email}
              </p>
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                Declined
              </span>
            </div>
            <p className="truncate text-xs text-[#645975]">
              {user.email}
              {user.reviewedAt
                ? ` · Reviewed ${formatShortDate(user.reviewedAt)}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setApproving((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            {approving ? "Close" : "Approve Instead"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleDelete}
            aria-label={`Remove ${user.email}`}
            className="inline-flex items-center rounded-xl border border-[#b5a4c8]/35 p-1.5 text-[#645975] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {approving ? (
        <RoleEditorForm
          user={user}
          mode="approve"
          onDone={() => setApproving(false)}
        />
      ) : null}
    </div>
  );
}

export function TeamManager({ users }: { users: AdminUser[] }) {
  const pendingUsers = users.filter((u) => u.status === "pending");
  const approvedUsers = users.filter((u) => u.status === "approved");
  const declinedUsers = users.filter((u) => u.status === "declined");

  return (
    <div className="space-y-5">
      {/* Pending Requests Card */}
      <section className="rounded-2xl border border-[#b5a4c8]/35 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
                Pending Access Requests
              </h1>
              {pendingUsers.length > 0 ? (
                <span className="tabular-nums rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {pendingUsers.length} awaiting review
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-[#645975]">
              When another Google account tries to sign in to Shop Admin, they
              appear here until you approve a role or decline.
            </p>
          </div>
        </div>

        {pendingUsers.length === 0 ? (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#F4F1F8] px-4 py-5 text-xs text-[#645975]">
            <Clock className="h-4 w-4 text-[#8E73AC]" aria-hidden="true" />
            <span>
              No pending registration requests right now. New staff logins will
              notify you here.
            </span>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {pendingUsers.map((user) => (
              <div
                key={user.id}
                className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={user.name}
                      email={user.email}
                      avatarUrl={user.avatarUrl}
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#191421]">
                        {user.name || user.email}
                      </p>
                      <p className="text-xs text-[#645975]">
                        {user.email} · Requested{" "}
                        {formatShortDate(user.requestedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    Pending Approval
                  </span>
                </div>

                <RoleEditorForm user={user} mode="approve" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved Team Members */}
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
          Approved Admins &amp; Roles ({approvedUsers.length})
        </h2>
        <p className="mt-0.5 text-xs text-[#645975]">
          Only sections assigned to each admin are visible and permitted on
          their account.
        </p>

        <div className="mt-4 divide-y divide-[#b5a4c8]/25">
          {approvedUsers.map((user) => (
            <ApprovedMemberRow key={user.id} user={user} />
          ))}
        </div>
      </section>

      {/* Declined Accounts */}
      {declinedUsers.length > 0 ? (
        <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
            Declined / Revoked Accounts ({declinedUsers.length})
          </h2>
          <div className="mt-4 divide-y divide-[#b5a4c8]/25">
            {declinedUsers.map((user) => (
              <DeclinedMemberRow key={user.id} user={user} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
