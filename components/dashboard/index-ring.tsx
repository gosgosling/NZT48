"use client";

import { cn, zoneLabel } from "@/lib/utils";
import type { Zone } from "@/lib/kpi/score";

interface Props {
  index: number;
  zone: Zone;
  points: number;
  max: number;
  size?: number;
  strokeWidth?: number;
}

const ZONE_COLOR: Record<Zone, string> = {
  green: "hsl(var(--zone-green))",
  yellow: "hsl(var(--zone-yellow))",
  red: "hsl(var(--zone-red))",
};

const ZONE_CLASS: Record<Zone, string> = {
  green: "text-zone-green",
  yellow: "text-zone-yellow",
  red: "text-zone-red",
};

export function IndexRing({
  index,
  zone,
  points,
  max,
  size = 220,
  strokeWidth = 14,
}: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, index));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ZONE_COLOR[zone]}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
          Индекс роста
        </span>
        <span className={cn("text-5xl font-bold tabular-nums", ZONE_CLASS[zone])}>
          {clamped}
        </span>
        <span className="text-xs text-muted-foreground">из 100</span>
        <span className={cn("mt-2 text-xs font-medium", ZONE_CLASS[zone])}>
          {zoneLabel(zone)}
        </span>
        <span className="mt-2 text-[11px] text-muted-foreground">
          {points} / {max} баллов
        </span>
      </div>
    </div>
  );
}
