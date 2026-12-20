"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { FormError, PasswordField } from "./auth-fields";

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!token) return <p role="alert" className="text-sm">This link is incomplete. <Link href="/forgot-password" className="font-medium text-primary hover:underline">Ask for a new one</Link>.</p>;
  if (done) {
    return (
      <div role="status" className="space-y-4 text-sm">
        <p>Your password was changed. Sign in with the new one.</p>
        <Button href="/signin" variant="primary" className="w-full">Sign in</Button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError("At least 8 characters with a letter and a number");
    setError("");
    setBusy(true);
    try {
      await api("/auth/reset", { body: { token, next: password } });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <PasswordField label="New password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters with a letter and a number" />
      <FormError message={error} />
      <Button type="submit" variant="primary" disabled={busy} className="h-10 w-full">{busy ? "Saving" : "Change password"}</Button>
    </form>
  );
}
