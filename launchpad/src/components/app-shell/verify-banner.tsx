"use client";

import { useState } from "react";
import { MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/components/auth/user-provider";
import { api } from "@/lib/api";

export function VerifyBanner() {
  const { user } = useUser();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  if (user.emailVerified) return null;

  const resend = async () => {
    setState("busy");
    try {
      await api("/auth/verify/resend", { method: "POST", body: {} });
      setState("sent");
    } catch {
      setState("failed");
    }
  };

  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-chip-amber px-4 py-2 text-sm text-chip-amber-fg sm:px-6">
      <MailWarning className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1">
        {state === "sent" ? `We sent a new link to ${user.email}. Check your spam or junk folder too.` : state === "failed" ? "Could not send the email. Try again later." : `Verify your email. We sent a link to ${user.email}. If you cannot find it, check your spam or junk folder.`}
      </span>
      {state !== "sent" ? <Button onClick={resend} disabled={state === "busy"}>{state === "busy" ? "Sending" : "Resend link"}</Button> : null}
    </div>
  );
}
