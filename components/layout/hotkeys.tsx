"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const ROUTES: Record<string, string> = {
  d: "/",
  g: "/goals",
  m: "/metrics",
  c: "/calendar",
  r: "/reports",
  s: "/settings",
};

export function Hotkeys() {
  const router = useRouter();
  const armed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "g" && !armed.current) {
        armed.current = true;
        timer.current = setTimeout(() => {
          armed.current = false;
        }, 1200);
        return;
      }

      if (armed.current) {
        const route = ROUTES[e.key.toLowerCase()];
        if (route) {
          e.preventDefault();
          router.push(route);
        }
        armed.current = false;
        if (timer.current) clearTimeout(timer.current);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router]);

  return null;
}
