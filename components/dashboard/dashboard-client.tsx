"use client";

import { useRefresh } from "@/lib/hooks/use-refresh";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { IndexRing } from "./index-ring";
import { Heatmap } from "./heatmap";
import { SphereRadar } from "./sphere-radar";
import type { DashboardData } from "@/lib/queries/dashboard";
import {
  Flame,
  Calendar,
  Target,
  ListTodo,
  TrendingUp,
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Repeat,
  Info,
} from "lucide-react";
import { cn, pluralRu } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Props {
  data: DashboardData;
}

export function DashboardClient({ data }: Props) {
  const { refresh } = useRefresh();
  const router = useRouter();
  const {
    week,
    streak,
    spheres,
    upcoming,
    weekHabits,
    overdue,
    heatmap,
    totals,
    weekOffset,
    isCurrentWeek,
    hasActivePlan,
    showHistoryHint,
    isEmptyDashboard,
  } = data;

  function goWeek(delta: number) {
    const next = weekOffset + delta;
    if (next > 0) return;
    router.push(next === 0 ? "/" : `/?w=${next}`);
  }

  async function closeOverdue(id: number) {
    const res = await fetch(`/api/milestones/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "done" }),
    });
    if (res.ok) refresh();
  }

  async function completeHabit(habitId: number, scheduledDate: string) {
    const res = await fetch(`/api/habits/${habitId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledDate }),
    });
    if (res.ok) refresh();
  }

  const pendingHabitsThisWeek = weekHabits.filter((h) => !h.completed);

  if (isEmptyDashboard && isCurrentWeek) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="py-16 text-center">
            <Target className="mx-auto mb-3 h-12 w-12 text-muted-foreground/50" />
            <p className="text-lg font-medium">Дашборд пуст</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Нет активных целей и задач. Начните с вкладки «Эта неделя» в{" "}
              <Link href="/goals" className="text-primary hover:underline">
                Мои цели
              </Link>{" "}
              или очистите старую историю баллов в{" "}
              <Link href="/settings" className="text-primary hover:underline">
                Настройках
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showHistoryHint && (
        <Card className="border-border/60 bg-muted/30">
          <CardContent className="flex flex-wrap items-center gap-3 py-4 text-sm">
            <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="flex-1 text-muted-foreground">
              Активных целей и привычек нет, но в журнале остались прошлые баллы — поэтому
              индекс и активность могут отличаться от нуля. Очистить историю можно в{" "}
              <Link href="/settings" className="text-primary underline-offset-2 hover:underline">
                Настройках
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      )}

      {!hasActivePlan && isCurrentWeek && !showHistoryHint && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            <Target className="mx-auto mb-2 h-8 w-8 opacity-50" />
            <p className="font-medium text-foreground">План пуст</p>
            <p className="mt-1">
              Добавьте годовую, недельную или месячную цель, микро-дедлайн или привычку во
              вкладке{" "}
              <Link href="/goals" className="text-primary hover:underline">
                Мои цели
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      )}

      {isCurrentWeek && overdue.length > 0 && (
        <Card className="border-zone-red-border bg-zone-red-soft">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-zone-red">
              <AlertOctagon className="h-5 w-5" />
              Просроченные дедлайны · {overdue.length}
            </CardTitle>
            <p className="text-xs text-zone-red/80">
              Висят, пока не закроете. За закрытие просроченного — +2 балла (а не штраф).
            </p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {overdue.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center gap-3 rounded-lg border border-zone-red-border/60 bg-background/70 p-3"
                >
                  <span
                    className="h-9 w-1.5 shrink-0 rounded-full"
                    style={{ background: `hsl(${o.sphereColor})` }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">{o.title}</p>
                      {o.isMajor && (
                        <Badge variant="outline" className="text-[10px]">
                          крупный
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.sphereName} · {o.goalTitle}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-zone-red tabular-nums">
                      просрочен {o.daysOverdue}{" "}
                      {pluralRu(o.daysOverdue, ["день", "дня", "дней"])}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{o.dueDate}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => closeOverdue(o.id)}
                    className="shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Закрыть +2
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {week.label}
              {!isCurrentWeek && (
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  архив
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center pb-6 pt-2">
            <IndexRing
              index={week.index.index}
              zone={week.index.zone}
              points={week.index.points}
              max={week.index.max}
            />
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard
              icon={<Flame className="h-4 w-4" />}
              label="Текущая цепочка"
              value={`${streak.current} ${pluralRu(streak.current, ["день", "дня", "дней"])}`}
              hint={`Лучший: ${streak.best}`}
              accent="text-orange-400"
            />
            <StatCard
              icon={<Target className="h-4 w-4" />}
              label="Активные цели"
              value={String(totals.activeGoals)}
              hint={`${totals.openMilestones} ${pluralRu(totals.openMilestones, ["дедлайн", "дедлайна", "дедлайнов"])} · ${totals.activeHabits} ${pluralRu(totals.activeHabits, ["привычка", "привычки", "привычек"])}`}
              accent="text-primary"
            />
            <StatCard
              icon={<ListTodo className="h-4 w-4" />}
              label="Закрыто за неделю"
              value={String(totals.doneThisWeek)}
              hint="микро + крупные + привычки"
              accent="text-zone-green"
            />
            <StatCard
              icon={<TrendingUp className="h-4 w-4" />}
              label="План недели"
              value={`${week.index.points}/${week.index.max}`}
              hint={`${week.index.index}% индекс`}
              accent="text-zone-yellow"
            />
          </div>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium">Прогресс недели</CardTitle>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => goWeek(-1)}
                    title="Предыдущая неделя"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="min-w-[140px] text-center text-xs text-muted-foreground tabular-nums">
                    {week.start} — {week.end}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={weekOffset >= 0}
                    onClick={() => goWeek(1)}
                    title="Следующая неделя"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Progress
                value={Math.min(100, week.index.index)}
                indicatorClassName={cn(
                  week.index.zone === "green" && "bg-zone-green",
                  week.index.zone === "yellow" && "bg-zone-yellow",
                  week.index.zone === "red" && "bg-zone-red",
                )}
              />
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  +{week.index.positive} · {week.index.negative} штрафов
                </span>
                <span>{week.index.eventCount} событий</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Calendar className="h-4 w-4" />
              Ближайшие дедлайны и привычки
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              На этой неделе система смотрит на дедлайны с датой и привычки по дню недели.
              Годовые и квартальные цели разбиваются на микро-дедлайны с конкретной датой.
            </p>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Нет ближайших задач. Создайте недельную цель, дедлайн на дату или привычку в
                «Мои цели».
              </p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((u) => (
                  <li
                    key={`${u.kind}-${u.id}-${u.scheduledDate ?? u.dueDate}`}
                    className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/40 p-3"
                  >
                    <span
                      className="h-9 w-1.5 shrink-0 rounded-full"
                      style={{ background: `hsl(${u.sphereColor})` }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{u.title}</p>
                        {u.kind === "habit" && (
                          <Badge variant="outline" className="gap-1 text-[10px]">
                            <Repeat className="h-3 w-3" />
                            привычка
                          </Badge>
                        )}
                        {u.isMajor && (
                          <Badge variant="outline" className="text-[10px]">
                            крупный
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.sphereName}
                        {u.kind === "milestone" ? ` · ${u.goalTitle}` : ""}
                        {u.time ? ` · ${u.time}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium tabular-nums">
                        {u.daysLeft === 0
                          ? "сегодня"
                          : u.daysLeft === 1
                            ? "завтра"
                            : `через ${u.daysLeft} ${pluralRu(u.daysLeft, ["день", "дня", "дней"])}`}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {u.scheduledDate ?? u.dueDate}
                      </p>
                    </div>
                    {u.kind === "habit" && !u.completed && u.scheduledDate && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => completeHabit(u.id, u.scheduledDate!)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Баланс сфер</CardTitle>
            <p className="text-xs text-muted-foreground">за выбранную неделю</p>
          </CardHeader>
          <CardContent>
            <SphereRadar
              spheres={spheres.map((s) => ({
                name: s.name,
                points: s.points,
                color: s.color,
              }))}
            />
          </CardContent>
        </Card>
      </div>

      {isCurrentWeek && pendingHabitsThisWeek.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Repeat className="h-4 w-4" />
              Привычки на этой неделе
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {pendingHabitsThisWeek.map((h) => (
                <li
                  key={`${h.id}-${h.scheduledDate}`}
                  className="flex items-center gap-3 rounded-lg border border-border/40 p-3"
                >
                  <span
                    className="h-8 w-1 rounded-full"
                    style={{ background: `hsl(${h.sphereColor})` }}
                  />
                  <div className="flex-1 text-sm">
                    {h.title} · {h.scheduledDate} в {h.time}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => completeHabit(h.id, h.scheduledDate!)}
                  >
                    Выполнено
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Активность за 90 дней</CardTitle>
        </CardHeader>
        <CardContent>
          <Heatmap data={heatmap} />
          <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>меньше</span>
            <span className="h-3 w-3 rounded-sm bg-muted/40" />
            <span className="h-3 w-3 rounded-sm bg-primary/25" />
            <span className="h-3 w-3 rounded-sm bg-primary/50" />
            <span className="h-3 w-3 rounded-sm bg-primary/75" />
            <span className="h-3 w-3 rounded-sm bg-primary" />
            <span>больше</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  accent?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className={cn("mb-2 flex items-center gap-2 text-xs text-muted-foreground", accent)}>
          {icon}
          <span>{label}</span>
        </div>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
