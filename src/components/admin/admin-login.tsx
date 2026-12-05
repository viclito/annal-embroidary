"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  activateApprovedNoticeAction,
  clearAuthNoticeAction,
} from "@/actions/admin-auth";
import type { ResolvedAuthNotice } from "@/lib/auth";
import { SHOP_INFO } from "@/lib/whatsapp";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AccountBadge({
  email,
  name,
  avatarUrl,
}: {
  email?: string;
  name?: string;
  avatarUrl?: string;
}) {
  if (!email) return null;
  const initials = (name || email).slice(0, 2).toUpperCase();

  return (
    <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#191421]/[0.07] bg-[#F6F5F8] px-3.5 py-2.5 text-left">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || email}
          className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-black/10"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#583E74] text-xs font-semibold text-white">
          {initials}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {name ? (
          <p className="truncate text-xs font-semibold text-[#191421]">
            {name}
          </p>
        ) : null}
        <p className="truncate text-[11px] text-[#645975]">{email}</p>
      </div>
    </div>
  );
}

export function AdminLogin({
  notice,
}: {
  notice?: ResolvedAuthNotice | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  function handleCheckStatus() {
    setChecking(true);
    router.refresh();
    setTimeout(() => setChecking(false), 700);
  }

  function handleSwitchAccount() {
    setActionError(null);
    startTransition(async () => {
      await clearAuthNoticeAction();
      router.refresh();
    });
  }

  function handleEnterConsole() {
    setActionError(null);
    startTransition(async () => {
      const res = await activateApprovedNoticeAction();
      if (res.ok) {
        router.refresh();
      } else {
        setActionError(res.error ?? "Please sign in with Google again.");
      }
    });
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#FBFBFD] text-[#191421]">
      {/* Subtle flagship ambient top wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
        style={{
          background:
            "radial-gradient(64% 60% at 50% 0%, rgba(181, 164, 200, 0.24) 0%, rgba(251, 251, 253, 0) 75%)",
        }}
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#191421] transition-opacity hover:opacity-80"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#191421] text-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="currentColor"
            >
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-[-0.02em]">
            {SHOP_INFO.name}
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#191421]/[0.08] bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#645975] backdrop-blur-md transition-colors hover:border-[#191421]/20 hover:text-[#191421]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Storefront</span>
        </Link>
      </header>

      {/* Centered Focal Sign-In Surface */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-16 pt-4">
        <div className="w-full max-w-[420px] rounded-[32px] border border-[#191421]/[0.08] bg-white/95 p-8 shadow-[0_28px_72px_-24px_rgba(25,20,33,0.14),0_2px_8px_rgba(25,20,33,0.03)] backdrop-blur-xl sm:p-10">
          {notice?.status === "pending" ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50 text-amber-700">
                <Clock className="h-6 w-6" aria-hidden="true" />
              </div>

              <span className="mt-5 inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-amber-800">
                Pending Super Admin Approval
              </span>

              <h1 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.035em] text-[#191421]">
                Access request sent
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#645975]">
                The super admin has been notified in the shop console. Once
                approved and assigned a role, you can sign in right away.
              </p>

              <AccountBadge
                email={notice.email}
                name={notice.name}
                avatarUrl={notice.avatarUrl}
              />

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={checking || isPending}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#191421] px-5 text-sm font-medium text-white transition-all hover:bg-[#2a2236] active:scale-[0.99] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${checking ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>
                    {checking ? "Checking status..." : "Check Approval Status"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={isPending}
                  className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-[#191421]/[0.1] bg-white px-5 text-xs font-medium text-[#645975] transition-colors hover:bg-[#F6F5F8] hover:text-[#191421]"
                >
                  Use another Google account
                </button>
              </div>
            </div>
          ) : notice?.status === "approved" ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>

              <span className="mt-5 inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-emerald-800">
                Approved · {notice.roleLabel || "Admin"}
              </span>

              <h1 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.035em] text-[#191421]">
                Access granted
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#645975]">
                Your account has been approved by the super admin. Continue to
                open your assigned workspace.
              </p>

              <AccountBadge
                email={notice.email}
                name={notice.name}
                avatarUrl={notice.avatarUrl}
              />

              {actionError ? (
                <p className="mt-3 text-xs font-medium text-red-600">
                  {actionError}
                </p>
              ) : null}

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={handleEnterConsole}
                  disabled={isPending}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#583E74] px-5 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(88,62,116,0.45)] transition-all hover:bg-[#462F5E] active:scale-[0.99] disabled:opacity-60"
                >
                  <span>
                    {isPending ? "Opening console..." : "Enter Shop Console"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={isPending}
                  className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-[#191421]/[0.1] bg-white px-5 text-xs font-medium text-[#645975] transition-colors hover:bg-[#F6F5F8] hover:text-[#191421]"
                >
                  Switch Google account
                </button>
              </div>
            </div>
          ) : notice?.status === "declined" ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200/80 bg-red-50 text-red-600">
                <XCircle className="h-6 w-6" aria-hidden="true" />
              </div>

              <span className="mt-5 inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-red-700">
                Access Declined
              </span>

              <h1 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.035em] text-[#191421]">
                Access not approved
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#645975]">
                This Google account was declined by the super admin. Please
                contact the shop owner or try an authorized account.
              </p>

              <AccountBadge
                email={notice.email}
                name={notice.name}
                avatarUrl={notice.avatarUrl}
              />

              <div className="mt-6">
                <a
                  href="/api/auth/google"
                  className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-[#191421] px-5 text-sm font-medium text-white transition-all hover:bg-[#2a2236] active:scale-[0.99]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                    <GoogleMark />
                  </span>
                  <span>Sign in with another Google account</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#b5a4c8]/35 bg-[#F4F1F8] text-[#583E74]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>

              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8E73AC]">
                Shop Console
              </p>

              <h1 className="mt-2 text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#191421] sm:text-[31px]">
                Sign in with Google
              </h1>

              <p className="mt-2.5 text-sm leading-relaxed text-[#645975]">
                Authorized studio access for orders, pricing, and design
                management.
              </p>

              {notice?.status === "error" && notice.message ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-left text-xs text-red-700">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{notice.message}</span>
                </div>
              ) : null}

              <div className="mt-7">
                <a
                  href="/api/auth/google"
                  className="group inline-flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-[#191421] px-5 text-sm font-medium text-white shadow-[0_12px_28px_-10px_rgba(25,20,33,0.42)] transition-all hover:bg-[#2b2337] active:scale-[0.99]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs">
                    <GoogleMark />
                  </span>
                  <span>Continue with Google</span>
                </a>
              </div>
            </div>
          )}

          <div className="mt-7 border-t border-[#191421]/[0.07] pt-5 text-center">
            <p className="text-[11px] leading-relaxed text-[#8E73AC]">
              Role-based access · New staff registrations require super admin
              approval
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
