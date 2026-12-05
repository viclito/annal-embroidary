"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import {
  loginAdminAction,
  type AuthActionState,
} from "@/actions/admin-auth";
import { SHOP_INFO } from "@/lib/whatsapp";

const INITIAL_STATE: AuthActionState = {};

export function AdminLogin() {
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    INITIAL_STATE
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] px-5">
      <div className="w-full max-w-sm rounded-2xl border border-[#b5a4c8]/40 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2 text-[var(--accent)]">
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Shop Admin
          </span>
        </div>

        <h1 className="display-tight mt-3 text-2xl font-semibold text-[var(--ink)]">
          {SHOP_INFO.name}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--muted)]">
          Enter your shop PIN to update starting prices and view quote requests.
        </p>

        <form action={formAction} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="pin"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              Admin PIN
            </label>
            <input
              id="pin"
              name="pin"
              type="password"
              inputMode="numeric"
              required
              autoFocus
              placeholder="Enter PIN"
              className="mt-1.5 w-full rounded-xl border border-[#b5a4c8]/45 bg-[var(--surface)] px-4 py-3 text-base text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
            />
          </div>

          {state.error ? (
            <p className="text-xs font-medium text-red-600">{state.error}</p>
          ) : null}

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {isPending ? "Signing in..." : "Open Price Manager"}
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--hairline)] pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            ← Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
