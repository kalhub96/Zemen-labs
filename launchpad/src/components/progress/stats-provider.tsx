"use client";

import { createContext, useContext } from "react";
import type { Stats } from "@/lib/content";
import { useResource } from "@/lib/use-resource";

type Value = { stats: Stats | null; reload: () => void };
const Ctx = createContext<Value>({ stats: null, reload: () => {} });

/** One request for the learner's numbers, shared by the top bar, menu and dashboard. */
export function StatsProvider({ children }: { children: React.ReactNode }) {
  const { data, reload } = useResource<Stats>("/enrollments/stats");
  return <Ctx.Provider value={{ stats: data, reload }}>{children}</Ctx.Provider>;
}

export const useStats = () => useContext(Ctx);
