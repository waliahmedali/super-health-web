"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState<"checking" | "request" | "update" | "done">("checking");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("authError") === "link_expired") {
      setError("That reset link has expired or was already used. Request a new one below.");
    }
    setEmail(params.get("email") ?? "");

    // A pre-existing login session is not proof that the user followed a
    // password recovery email. Only the callback marks verified recovery links.
    if (params.get("recovery") !== "1") {
      setMode("request");
      return;
    }

    let active = true;
    void createClient().auth.getSession().then(({ data }) => {
      if (active) setMode(data.session ? "update" : "request");
    });
    return () => {
      active = false;
    };
  }, []);

  const requestReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", "/reset-password");
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: callback.toString(),
      });
      if (error) throw error;
      setNotice("If an account exists for this email, a password reset link has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send a reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      setMode("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update your password. Request a new link and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#e8eaed] px-5 py-10">
      <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.08)] sm:p-8">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          {mode === "update"
            ? "Choose a new password"
            : mode === "done"
              ? "Password updated"
              : "Reset your password"}
        </h1>

        {mode === "checking" ? (
          <p className="mt-3 text-sm text-muted">Checking your reset link…</p>
        ) : mode === "done" ? (
          <>
            <p className="mt-3 text-sm text-muted">
              Your password has been changed. Sign in with your new password.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#05142c] px-5 text-sm font-semibold text-white"
            >
              Return to login
            </Link>
          </>
        ) : mode === "update" ? (
          <form onSubmit={savePassword} className="mt-5">
            <label className="block text-xs font-medium text-muted" htmlFor="new-password">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 px-3 text-[15px] outline-none ring-accent/40 focus:ring-2"
            />
            <label className="mt-4 block text-xs font-medium text-muted" htmlFor="confirm-password">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 px-3 text-[15px] outline-none ring-accent/40 focus:ring-2"
            />
            {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
            <button
              disabled={loading}
              className="mt-5 h-11 w-full rounded-xl bg-[#05142c] text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {loading ? "Updating…" : "Update password"}
            </button>
          </form>
        ) : (
          <form onSubmit={requestReset} className="mt-5">
            <p className="mb-4 text-sm text-muted">
              Enter the email address on your account and we’ll send you a secure reset link.
            </p>
            <label className="block text-xs font-medium text-muted" htmlFor="reset-email">
              Email
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email"
              className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 px-3 text-[15px] outline-none ring-accent/40 focus:ring-2"
            />
            {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
            {notice ? <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p> : null}
            <button
              disabled={loading}
              className="mt-5 h-11 w-full rounded-xl bg-[#05142c] text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-5 text-sm text-muted">
          <Link href="/login" className="font-medium text-accent">
            Back to login
          </Link>
        </p>
      </section>
    </main>
  );
}
