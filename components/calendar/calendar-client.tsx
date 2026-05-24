"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ru } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, ChevronRight, AlertTriangle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarData, CalendarEvent } from "@/lib/queries/calendar";
import { useRefresh } from "@/lib/hooks/use-refresh";

export function CalendarClient({ data }: { data: CalendarData }) {
  const { refresh } = useRefresh();
  const [cursor, setCursor] = useState<Date>(new Date());
  const [moving, setMoving] = useState<CalendarEvent | null>(null);
  const [newDate, setNewDate] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [enabledSpheres, setEnabledSpheres] = useState<Set<number>>(
    () => new Set(data.events.map((e) => e.sphereId)),
  );

  useEffect(() => {
    const ids = data.events.map((e) => e.sphereId);
    setEnabledSpheres((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  }, [data.events]);

  const allSpheres = useMemo(() => {
    const map = new Map<number, { id: number; name: string; color: string }>();
    for (const e of data.events) {
      if (!map.has(e.sphereId)) {
        map.set(e.sphereId, { id: e.sphereId, name: e.sphereName, color: e.sphereColor });
      }
    }
    return Array.from(map.values());
  }, [data.events]);

  const filteredEvents = useMemo(
    () => data.events.filter((e) => enabledSpheres.has(e.sphereId)),
    [data.events, enabledSpheres],
  );

  const grid = useMemo(() => buildMonthGrid(cursor), [cursor]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of filteredEvents) {
      const arr = map.get(e.date) ?? [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return map;
  }, [filteredEvents]);

  function toggleSphere(id: number) {
    setEnabledSpheres((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(on: boolean) {
    setEnabledSpheres(on ? new Set(allSpheres.map((s) => s.id)) : new Set());
  }

  function openMove(e: CalendarEvent) {
    setMoving(e);
    setNewDate(e.date);
    setReason("");
  }

  async function submitMove() {
    if (!moving) return;
    setSubmitting(true);
    const res = await fetch(`/api/milestones/${moving.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueDate: newDate, moveReason: reason }),
    });
    setSubmitting(false);
    setMoving(null);
    if (res.ok) refresh();
  }

  async function toggleDone(e: CalendarEvent) {
    const next = e.status === "done" ? "pending" : "done";
    const res = await fetch(`/api/milestones/${e.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) refresh();
  }

  return (
    <div className="space-y-4">
      {allSpheres.length > 0 && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 p-4">
            <span className="mr-2 text-xs uppercase tracking-wider text-muted-foreground">
              Сферы
            </span>
            {allSpheres.map((s) => {
              const active = enabledSpheres.has(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => toggleSphere(s.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition",
                    active
                      ? "border-transparent text-foreground"
                      : "border-border text-muted-foreground opacity-50 hover:opacity-100",
                  )}
                  style={
                    active
                      ? {
                          background: `hsl(${s.color} / 0.2)`,
                          borderColor: `hsl(${s.color})`,
                        }
                      : undefined
                  }
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: `hsl(${s.color})` }}
                  />
                  {s.name}
                  {active && <Check className="h-3 w-3" />}
                </button>
              );
            })}
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => toggleAll(true)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Все
              </button>
              <span className="text-muted-foreground">·</span>
              <button
                onClick={() => toggleAll(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Ничего
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="capitalize">
            {format(cursor, "LLLL yyyy", { locale: ru })}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCursor(subMonths(cursor, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>
              Сегодня
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCursor(addMonths(cursor, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wider text-muted-foreground">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {grid.map((day) => {
              const iso = format(day, "yyyy-MM-dd");
              const events = eventsByDate.get(iso) ?? [];
              const today = isSameDay(day, new Date());
              const otherMonth = !isSameMonth(day, cursor);
              return (
                <div
                  key={iso}
                  className={cn(
                    "min-h-[100px] rounded-lg border border-border/40 p-1.5 transition",
                    otherMonth && "opacity-40",
                    today && "ring-2 ring-primary/50",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span className={cn(today && "font-bold text-primary")}>
                      {format(day, "d")}
                    </span>
                    {events.length > 0 && (
                      <span className="text-[10px]">{events.length}</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {events.slice(0, 3).map((e) => {
                      const overdue = e.date < format(new Date(), "yyyy-MM-dd") && e.status !== "done";
                      return (
                        <button
                          key={e.id}
                          onClick={() => openMove(e)}
                          onDoubleClick={() => toggleDone(e)}
                          title="Click — перенести, Dbl-click — отметить done"
                          className={cn(
                            "block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium transition hover:opacity-80",
                            e.status === "done" && "opacity-50 line-through",
                            overdue && "ring-1 ring-zone-red",
                          )}
                          style={{
                            background: `hsl(${e.sphereColor} / 0.25)`,
                            color: `hsl(${e.sphereColor})`,
                            borderLeft: `3px solid hsl(${e.sphereColor})`,
                          }}
                        >
                          {e.isMajor && "★ "}
                          {e.title}
                        </button>
                      );
                    })}
                    {events.length > 3 && (
                      <span className="px-1 text-[10px] text-muted-foreground">
                        +{events.length - 3} ещё
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!moving} onOpenChange={(o) => !o && setMoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {moving?.isMajor && <span className="text-zone-yellow">★</span>}
              {moving?.title}
            </DialogTitle>
            <DialogDescription>
              {moving?.sphereName} · {moving?.goalTitle}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Новая дата</Label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="flex items-center gap-2">
                Причина переноса
                <Badge variant="outline" className="text-[10px]">
                  без причины — −10 баллов
                </Badge>
              </Label>
              <Textarea
                placeholder="Что помешало завершить вовремя? Что изменить в системе?"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1"
              />
              {!reason.trim() && newDate < format(new Date(), "yyyy-MM-dd") && (
                <p className="mt-1 flex items-center gap-1 text-xs text-zone-yellow">
                  <AlertTriangle className="h-3 w-3" />
                  Без комментария будет начислен штраф −10
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoving(null)}>
              Отмена
            </Button>
            <Button onClick={submitMove} disabled={submitting}>
              Перенести
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function buildMonthGrid(cursor: Date): Date[] {
  const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const end = endOfMonth(cursor);
  const days: Date[] = [];
  let cur = start;
  while (cur <= end || days.length % 7 !== 0) {
    days.push(cur);
    cur = addDays(cur, 1);
    if (days.length > 42) break;
  }
  return days;
}
