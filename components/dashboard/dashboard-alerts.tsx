"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Bell,
  CalendarCheck,
  FileText,
  Sparkles,
  X,
} from "lucide-react";
import type { DashboardAlert } from "@/lib/notifications/alerts";
import { useRefresh } from "@/lib/hooks/use-refresh";
import { cn } from "@/lib/utils";

const TYPE_LABELS = {
  weekly: "Неделя",
  monthly: "Месяц",
  quarterly: "Квартал",
  annual: "Год",
} as const;

export function DashboardAlerts({ alerts }: { alerts: DashboardAlert[] }) {
  const { refresh } = useRefresh();
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  if (alerts.length === 0) return null;

  const visible = alerts.filter((a) => !hidden.has(alertKey(a)));
  if (visible.length === 0) return null;

  async function dismissReports(key: string, reportIds: number[]) {
    setHidden((prev) => new Set(prev).add(key));
    await fetch("/api/notifications/dismiss", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportIds }),
    });
    refresh();
  }

  return (
    <div className="mb-6 space-y-3">
      {visible.map((alert) => {
        const key = alertKey(alert);
        if (alert.kind === "sunday-review") {
          return (
            <AlertCard key={key} tone="amber">
              <CalendarCheck className="h-5 w-5 shrink-0 text-amber-500" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Воскресный чекин (с 18:00)</p>
                <p className="text-xs text-muted-foreground">
                  {alert.label} · {alert.periodStart} — {alert.periodEnd}. Сначала
                  чекин и рефлексия — затем сформируется PDF-отчёт за неделю.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("nzt48:open-weekly-review"));
                }}
              >
                Открыть
              </Button>
            </AlertCard>
          );
        }

        return (
          <AlertCard key={key} tone="primary">
            <Sparkles className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {alert.reports.length === 1
                  ? "Готов отчёт за неделю"
                  : `Готовы отчёты (${alert.reports.length})`}
              </p>
              <p className="text-xs text-muted-foreground">
                {alert.reports
                  .map(
                    (r) =>
                      `${TYPE_LABELS[r.type]} ${r.periodStart} — ${r.periodEnd}`,
                  )
                  .join(" · ")}
              </p>
            </div>
            <Button size="sm" asChild>
              <Link href="/reports">
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Смотреть
              </Link>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 shrink-0"
              title="Скрыть"
              onClick={() =>
                dismissReports(
                  key,
                  alert.reports.map((r) => r.id),
                )
              }
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertCard>
        );
      })}
    </div>
  );
}

function AlertCard({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "primary" | "amber";
}) {
  return (
    <Card
      className={cn(
        "border",
        tone === "primary"
          ? "border-primary/40 bg-primary/5"
          : "border-amber-500/30 bg-amber-500/5",
      )}
    >
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <Bell className="hidden h-4 w-4 text-muted-foreground sm:block" />
        {children}
      </CardContent>
    </Card>
  );
}

function alertKey(alert: DashboardAlert): string {
  if (alert.kind === "sunday-review") return `sunday-${alert.periodStart}`;
  return `reports-${alert.reports.map((r) => r.id).join(",")}`;
}
