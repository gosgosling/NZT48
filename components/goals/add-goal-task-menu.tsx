"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Horizon = "day" | "week" | "month" | "quarter" | "year";

const HORIZON_LABELS: Record<Horizon, string> = {
  day: "На день",
  week: "На неделю",
  month: "На месяц",
  quarter: "На квартал",
  year: "На год",
};

const HORIZON_ORDER: Horizon[] = ["day", "week", "month", "quarter", "year"];

export function AddGoalTaskMenu({
  onPick,
  size = "sm",
  className,
}: {
  onPick: (horizon: Horizon) => void;
  size?: "sm" | "default";
  className?: string;
}) {
  const [openKey, setOpenKey] = useState("");

  return (
    <Select
      value={openKey}
      onValueChange={(v) => {
        onPick(v as Horizon);
        setOpenKey("");
      }}
    >
      <SelectTrigger
        className={cn(
          "h-9 w-auto gap-1.5 border-primary/30 bg-primary/10 font-medium text-primary hover:bg-primary/15",
          size === "sm" && "h-8 text-xs",
          className,
        )}
      >
        <Plus className="h-4 w-4 shrink-0" />
        <SelectValue placeholder="Цель / задача" />
      </SelectTrigger>
      <SelectContent align="end">
        {HORIZON_ORDER.map((h) => (
          <SelectItem key={h} value={h}>
            {HORIZON_LABELS[h]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Компактная кнопка для пустых состояний */
export function AddGoalTaskMenuButton({
  onPick,
  label = "Добавить цель / задачу",
}: {
  onPick: (horizon: Horizon) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <AddGoalTaskMenu onPick={onPick} />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
