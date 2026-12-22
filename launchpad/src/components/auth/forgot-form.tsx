"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { api, ApiError, TENANT } from "@/lib/api";
import { FormError, TextField } from "./auth-fields";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address");
    setError("");
    setBusy(true);
    try {
      await api("/auth/forgot", { body: { tenant: TENANT, email: email.trim() } });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="space-y-4 text-sm">
        <p>If an account exists for <strong>{email.trim()}</strong>, we sent a link to reset the password. It works for 1 hour.</p>
        <p className="rounded-[8px] border bg-chip-amber px-3 py-2 text-chip-amber-fg">Cannot find the email? Check your spam or junk folder. If you find it there, mark it as not spam.</p>
        <Link href="/signin" className="font-medium text-primary hover:underline">Back to sign in</Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <FormError message={error} />
      <Button type="submit" variant="primary" disabled={busy} className="h-10 w-full">{busy ? "Sending" : "Send reset link"}</Button>
      <p className="text-center text-sm"><Link href="/signin" className="font-medium text-primary hover:underline">Back to sign in</Link></p>
    </form>
  );
}
