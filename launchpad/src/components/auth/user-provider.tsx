"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

type Role = "admin" | "mentor" | "student";
export type Prefs = { weeklyGoal: number; notify: { streak: boolean; club: boolean; review: boolean; digest: boolean } };
export const DEFAULT_PREFS: Prefs = { weeklyGoal: 10, notify: { streak: true, club: true, review: true, digest: false } };
type Me = { user: { id: string; email: string; name: string; role: Role; prefs?: Prefs; emailVerified?: boolean }; tenant: { slug: string; name: string } | null };

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  first: string;
  initials: string;
  role: Role;
  roleLabel: string;
  prefs: Prefs;
  emailVerified: boolean;
};

type Ctx = { user: SessionUser; tenantName: string; signOut: () => Promise<void>; reload: () => Promise<void> };

const UserContext = createContext<Ctx | null>(null);

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", mentor: "Mentor", student: "Student" };

export function toSessionUser(u: Me["user"]): SessionUser {
  const words = u.name.trim().split(/\s+/);
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    first: words[0] ?? u.name,
    initials: words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join(""),
    role: u.role,
    roleLabel: ROLE_LABEL[u.role],
    prefs: u.prefs ?? DEFAULT_PREFS,
    emailVerified: u.emailVerified !== false,
  };
}

export function useUser(): Ctx {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used inside UserProvider");
  return ctx;
}

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; me: Me };

/** Loads the signed in user from the API. Sends signed out visitors to the sign in page. */
export function UserProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api<Me>("/auth/me")
      .then((me) => !cancelled && setState({ status: "ready", me }))
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace(`/signin?next=${encodeURIComponent(window.location.pathname)}`);
        } else {
          setState({ status: "error", message: err instanceof Error ? err.message : "Something went wrong" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [router, attempt]);

  const signOut = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST", body: {} });
    } finally {
      // A full page load drops every cached page and in memory state from the signed in session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload is intended here
      window.location.assign("/signin");
    }
  }, []);

  /** Fetches the account again, so the name and preferences update everywhere after a save. */
  const reload = useCallback(async () => {
    const me = await api<Me>("/auth/me");
    setState({ status: "ready", me });
  }, []);

  const value = useMemo<Ctx | null>(
    () => (state.status === "ready" ? { user: toSessionUser(state.me.user), tenantName: state.me.tenant?.name ?? "", signOut, reload } : null),
    [state, signOut, reload],
  );

  if (state.status === "error") {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div role="alert" className="max-w-sm rounded-[12px] border bg-card p-6 text-center">
          <p className="font-semibold">Could not load your account</p>
          <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((n) => n + 1);
            }}
            className="mt-4 h-9 rounded-[8px] bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!value) {
    return (
      <div role="status" className="grid min-h-screen place-items-center text-sm text-muted-foreground">
        Loading your account
      </div>
    );
  }
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
