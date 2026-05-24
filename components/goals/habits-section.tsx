"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Repeat, Trash2, CheckCircle2 } from "lucide-react";
import type { HabitRow } from "@/lib/queries/habits";
import { dayOfWeekLabel } from "@/lib/habits/labels";
import {
  ALL_DAYS_OF_WEEK,
  WEEKDAYS,
  WEEKEND_DAYS,
  formatDaysOfWeek,
  habitMatchesDay,
  normalizeDaysOfWeek,
} from "@/lib/habits/days";
import {
  findSphereIdForHabitGoal,
  habitGoalOptionsForSphere,
} from "@/lib/habits/goal-options";
import { habitSphereColorCss } from "@/lib/habits/sphere-color";
import type { SphereTree } from "@/lib/queries/goals";
import { useConfirm } from "@/components/confirm-provider";
import { useRefresh } from "@/lib/hooks/use-refresh";
import { format, getISODay } from "date-fns";
import { cn } from "@/lib/utils";

const DAY_OPTIONS = ALL_DAYS_OF_WEEK.map((d) => ({
  value: d,
  label: dayOfWeekLabel(d),
}));

const NO_GOAL = "__none__";

export function HabitsSection({
  habits,
  spheres,
  showList = true,
}: {
  habits: HabitRow[];
  spheres: SphereTree[];
  /** В режиме «Дерево» список скрыт — привычки видны только в дереве целей. */
  showList?: boolean;
}) {
  const { refresh } = useRefresh();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [sphereId, setSphereId] = useState(String(spheres[0]?.id ?? ""));
  const [goalId, setGoalId] = useState(NO_GOAL);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([...WEEKDAYS]);
  const [time, setTime] = useState("09:00");
  const [submitting, setSubmitting] = useState(false);

  const today = format(new Date(), "yyyy-MM-dd");
  const todayDow = getISODay(new Date());

  const selectedSphere = useMemo(
    () => spheres.find((s) => String(s.id) === sphereId),
    [spheres, sphereId],
  );

  const goalOptions = useMemo(
    () => (selectedSphere ? habitGoalOptionsForSphere(selectedSphere) : []),
    [selectedSphere],
  );

  function resetForm() {
    setTitle("");
    setDescription("");
    setSelectedDays([...WEEKDAYS]);
    setTime("09:00");
    setGoalId(NO_GOAL);
  }

  function onSphereChange(next: string) {
    setSphereId(next);
    setGoalId(NO_GOAL);
  }

  function onGoalChange(next: string) {
    setGoalId(next);
    if (next !== NO_GOAL) {
      const gs = findSphereIdForHabitGoal(spheres, parseInt(next, 10));
      if (gs != null) setSphereId(String(gs));
    }
  }

  function toggleDay(day: number) {
    setSelectedDays((prev) => {
      if (prev.includes(day) && prev.length === 1) return prev;
      const next = prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day];
      return normalizeDaysOfWeek(next);
    });
  }

  function applyPreset(days: readonly number[]) {
    setSelectedDays(normalizeDaysOfWeek([...days]));
  }

  async function createHabit() {
    if (!title.trim() || !sphereId || selectedDays.length === 0) return;
    setSubmitting(true);
    await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sphereId: parseInt(sphereId, 10),
        goalId: goalId === NO_GOAL ? null : parseInt(goalId, 10),
        title,
        description: description || null,
        daysOfWeek: selectedDays,
        time,
      }),
    });
    resetForm();
    setSubmitting(false);
    setOpen(false);
    refresh();
  }

  async function deleteHabit(id: number) {
    const ok = await confirm({
      title: "Удалить привычку?",
      destructive: true,
      confirmLabel: "Удалить",
    });
    if (!ok) return;
    await fetch(`/api/habits/${id}`, { method: "DELETE" });
    refresh();
  }

  async function completeToday(habitId: number) {
    await fetch(`/api/habits/${habitId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledDate: today }),
    });
    refresh();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Repeat className="h-4 w-4 text-primary" />
            Привычки по расписанию
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Можно привязать к годовой или квартальной цели — появится в дереве под этой целью.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Привычка
        </Button>
      </CardHeader>
      <CardContent>
        {!showList ? (
          <p className="py-3 text-sm text-muted-foreground">
            В режиме «Дерево» привычки показаны под целями. Здесь можно добавить новую.
          </p>
        ) : habits.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Нет привычек. Добавьте регулярное действие с днями недели и временем.
          </p>
        ) : (
          <ul className="space-y-2">
            {habits.map((h) => {
              const scheduledToday = habitMatchesDay(h.daysOfWeek, todayDow);
              const doneToday = h.completedToday;
              return (
                <li
                  key={h.id}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border/50 bg-background/40 p-3",
                    doneToday && "opacity-80",
                  )}
                >
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ background: habitSphereColorCss(h.sphereColor) }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        doneToday && "text-muted-foreground line-through",
                      )}
                    >
                      {h.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {h.sphereName}
                      {h.goalTitle ? ` · ${h.goalTitle}` : ""} ·{" "}
                      {formatDaysOfWeek(h.daysOfWeek)} в {h.time}
                    </p>
                  </div>
                  {doneToday ? (
                    <Badge
                      variant="default"
                      className="shrink-0 border-primary/30 bg-primary/15 text-[10px] text-primary"
                    >
                      Сегодня ✓
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {formatDaysOfWeek(h.daysOfWeek)}
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    variant={doneToday ? "secondary" : "outline"}
                    onClick={() => completeToday(h.id)}
                    disabled={!scheduledToday || doneToday}
                    title={
                      doneToday
                        ? "Уже выполнено сегодня"
                        : scheduledToday
                          ? "Отметить на сегодня"
                          : "Сегодня не запланировано по расписанию"
                    }
                  >
                    <CheckCircle2
                      className={cn(
                        "h-3.5 w-3.5",
                        doneToday && "text-primary",
                      )}
                    />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    onClick={() => deleteHabit(h.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая привычка</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Сфера</Label>
              <Select value={sphereId} onValueChange={onSphereChange}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {spheres.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Привязка к цели (необязательно)</Label>
              <Select value={goalId} onValueChange={onGoalChange}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Только сфера" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_GOAL}>Без привязки к цели</SelectItem>
                  {goalOptions.map((g) => (
                    <SelectItem key={g.id} value={String(g.id)}>
                      {g.type === "annual" ? "Год" : "Квартал"} · {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Годовая или квартальная цель — привычка появится в дереве под ней.
              </p>
            </div>
            <div>
              <Label>Название</Label>
              <Input
                className="mt-1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Например: Утренняя разминка"
              />
            </div>
            <div>
              <Label>Описание</Label>
              <Textarea
                className="mt-1"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div>
              <Label>Дни недели</Label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DAY_OPTIONS.map((d) => (
                  <Button
                    key={d.value}
                    type="button"
                    size="sm"
                    variant={selectedDays.includes(d.value) ? "default" : "outline"}
                    className={cn("h-8 min-w-9 px-2")}
                    onClick={() => toggleDay(d.value)}
                  >
                    {d.label}
                  </Button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => applyPreset(ALL_DAYS_OF_WEEK)}
                >
                  Каждый день
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => applyPreset(WEEKDAYS)}
                >
                  Будни
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => applyPreset(WEEKEND_DAYS)}
                >
                  Выходные
                </Button>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {formatDaysOfWeek(selectedDays)}
              </p>
            </div>
            <div>
              <Label>Время</Label>
              <Input
                type="time"
                className="mt-1"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={createHabit}
              disabled={submitting || !title.trim() || selectedDays.length === 0}
            >
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
