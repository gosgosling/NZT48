"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

/** Обновляет серверные данные на текущей странице без полной перезагрузки браузера. */
export function useRefresh() {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();

  const refresh = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  return { refresh, isRefreshing };
}
