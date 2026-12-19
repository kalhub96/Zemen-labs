"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";

type Result<T> = { key: string; data?: T; error?: string };

/** Loads a path from the API. Keeps the last data on screen while a new request is running. */
export function useResource<T>(path: string | null) {
  const [tick, setTick] = useState(0);
  const [res, setRes] = useState<Result<T> | null>(null);
  const key = `${path}#${tick}`;

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    api<T>(path)
      .then((data) => !cancelled && setRes({ key, data }))
      .catch((err) => !cancelled && setRes({ key, error: err instanceof ApiError ? err.message : "Something went wrong" }));
    return () => {
      cancelled = true;
    };
  }, [path, key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return {
    data: res?.data ?? null,
    error: res?.key === key ? (res.error ?? "") : "",
    loading: path !== null && res?.key !== key,
    reload,
  };
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
