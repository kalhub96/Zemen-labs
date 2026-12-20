"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<{ status: "working" } | { status: "ok" } | { status: "bad"; message: string }>(token ? { status: "working" } : { status: "bad", message: "This link is incomplete." });

  useEffect(() => {
    if (!token) return;
    let live = true;
    api("/auth/verify", { body: { token } })
      .then(() => live && setState({ status: "ok" }))
      .catch((err) => live && setState({ status: "bad", message: err instanceof ApiError ? err.message : "Something went wrong" }));
    return () => {
      live = false;
    };
  }, [token]);

  if (state.status === "working") return <p role="status" className="text-sm text-muted-foreground">Verifying your email</p>;
  if (state.status === "ok") {
    return (
      <div role="status" className="space-y-4 text-sm">
        <p>Your email is verified.</p>
        <Link href="/dashboard" className="font-medium text-primary hover:underline">Go to your dashboard</Link>
      </div>
    );
  }
  return (
    <div role="alert" className="space-y-4 text-sm">
      <p>{state.message}</p>
      <p className="text-muted-foreground">Sign in and press Resend in the banner to get a new link.</p>
      <Link href="/signin" className="font-medium text-primary hover:underline">Sign in</Link>
    </div>
  );
}
