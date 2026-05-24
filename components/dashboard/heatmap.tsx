"use client";

import { useMemo } from "react";
import { addDays, format, startOfWeek, subDays } from "date-fns";
import { cn } from "@/lib/utils";

interface Props {
  data: Array<{ date: string; points: number }>;
  days?: number;
}

function intensityClass(points: number): string {
  if (points <= 0) return "bg-muted/40";
  if (points < 10) return "bg-primary/25";
  if (points < 25) return "bg-primary/50";
  if (points < 50) return "bg-primary/75";
  return "bg-primary";
}

export function Heatmap({ data, days = 91 }: Props) {
  const map = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of data) m.set(d.date, d.points);
    return m;
  }, [data]);

  const today = new Date();
  const startRaw = subDays(today, days - 1);
  const start = startOfWeek(startRaw, { weekStartsOn: 1 });

  const weeks: Array<Array<{ date: Date; iso: string; points: number; inRange: boolean }>> = [];
  let cur = start;
  while (cur <= today) {
    const col: Array<{ date: Date; iso: string; points: number; inRange: boolean }> = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(cur, d);
      const iso = format(date, "yyyy-MM-dd");
      const inRange = date >= startRaw && date <= today;
      col.push({ date, iso, points: map.get(iso) ?? 0, inRange });
    }
    weeks.push(col);
    cur = addDays(cur, 7);
  }

  return (
    <div className="flex gap-1 overflow-x-auto">
      {weeks.map((col, i) => (
        <div key={i} className="flex flex-col gap-1">
          {col.map((cell) => (
            <div
              key={cell.iso}
              title={`${cell.iso}: ${cell.points} баллов`}
              className={cn(
                "h-3 w-3 rounded-sm",
                cell.inRange ? intensityClass(cell.points) : "bg-transparent",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
