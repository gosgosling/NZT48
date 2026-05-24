"use client";

import { useRef, useState } from "react";
import { Target, Table as TableIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "tree" | "table";

const HINTS: Record<ViewMode, { title: string; body: string }> = {
  tree: {
    title: "Режим «Дерево»",
    body: "Концентрация на текущих задачах и на том, что нужно сделать сейчас для глобальных целей.",
  },
  table: {
    title: "Режим «Таблица»",
    body: "Что сделать и что уже сделано; упор на пройденный путь и общий обзор дедлайнов.",
  },
};

const HOVER_DELAY_MS = 2000;

export function ViewModeSwitcher({
  view,
  onChange,
}: {
  view: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  const [hintMode, setHintMode] = useState<ViewMode | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const scheduleHint = (mode: ViewMode) => {
    clearTimer();
    setHintMode(null);
    timerRef.current = setTimeout(() => setHintMode(mode), HOVER_DELAY_MS);
  };

  const leaveSwitcher = () => {
    clearTimer();
    setHintMode(null);
  };

  const onContainerMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (next instanceof Node && e.currentTarget.contains(next)) return;
    leaveSwitcher();
  };

  return (
    <div
      className="relative flex shrink-0 items-center rounded-lg border border-border bg-card p-1"
      onMouseLeave={onContainerMouseLeave}
    >
      <button
        type="button"
        onClick={() => onChange("table")}
        onMouseEnter={() => scheduleHint("table")}
        className={cn(
          "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition",
          view === "table"
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <TableIcon className="h-3.5 w-3.5" /> Таблица
      </button>
      <button
        type="button"
        onClick={() => onChange("tree")}
        onMouseEnter={() => scheduleHint("tree")}
        className={cn(
          "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition",
          view === "tree"
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Target className="h-3.5 w-3.5" /> Дерево
      </button>

      {hintMode && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md"
        >
          <p className="text-sm font-medium">{HINTS[hintMode].title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{HINTS[hintMode].body}</p>
        </div>
      )}
    </div>
  );
}
