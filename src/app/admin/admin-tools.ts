"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { jsonRequest } from "../clinical";

export function useAdminData<T>(path: string, pin: string, pollMs = 0) {
  const [state, setState] = useState<{ data?: T; error?: boolean }>({});
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++latest.current;
    try {
      const data = await jsonRequest<T>(path, "GET", undefined, pin);
      if (id === latest.current) setState({ data });
    } catch {
      if (id === latest.current) setState((previous) => ({ ...previous, error: true }));
    }
  }, [path, pin]);

  useEffect(() => {
    const load = () => { void refresh(); };
    const initial = window.setTimeout(load, 0);
    const interval = pollMs ? window.setInterval(load, pollMs) : undefined;
    return () => {
      latest.current += 1;
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [pollMs, refresh]);

  return { ...state, refresh };
}

export function adminRequest<T>(path: string, pin: string, method: string, body: unknown) {
  return jsonRequest<T>(path, method, body, pin);
}
