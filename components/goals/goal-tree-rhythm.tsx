"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Pencil,
  Repeat,
  Trash2,
} from "lucide-react";
import type { FocusGoalNode, MilestoneNode } from "@/lib/queries/goals";
import type { HabitRow } from "@/lib/queries/habits";
import {
  splitTreeMilestones,
  treeFocusMilestones,
} from "@/lib/goals/milestone-visibility";
import { isMajorMilestone } from "@/lib/goals/goal-major";
import { formatDaysOfWeek } from "@/lib/habits/days";
import { habitSphereColorCss } from "@/lib/habits/sphere-color";
import { cn, formatDateShort } from "@/lib/utils";

type MilestoneHandlers = {
  onToggleMilestone: (id: number, status: string) => void;
  onEditMilestone: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
};

type FocusHandlers = MilestoneHandlers & {
  onEditGoal: (goalId: number) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
};

function milestoneWhenBadge(m: MilestoneNode, today: string): string {
  if (m.dueDate === today) return "сегодня";
  if (m.dueDate > today) return "далее";
  return "день";
}

function TreeMilestoneRow({
  milestone: m,
  today,
  handlers,
  expandControl,
}: {
  milestone: MilestoneNode;
  today: string;
  handlers: MilestoneHandlers;
  expandControl?: ReactNode;
}) {
  const overdue = m.dueDate < today && m.status !== "done";

  return (
    <li
      className={cn(
        "group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-muted/40",
        m.status === "done" && "opacity-60",
      )}
    >
      {expandControl}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 shrink-0 gap-1 px-2"
        onClick={() => handlers.onToggleMilestone(m.id, m.status)}
      >
        {m.status === "done" ? (
          <CheckCircle2 className="h-4 w-4 text-zone-green" />
        ) : overdue ? (
          <AlertCircle className="h-4 w-4 text-zone-red" />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground" />
        )}
      </Button>
      <Badge variant="secondary" className="shrink-0 text-[9px]">
        {milestoneWhenBadge(m, today)}
      </Badge>
      <span className={cn("min-w-0 flex-1", m.status === "done" && "line-through")}>
        {m.title}
      </span>
      {isMajorMilestone(m) && (
        <Badge variant="outline" className="text-[10px]">
          крупная
        </Badge>
      )}
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {formatDateShort(m.dueDate)}
      </span>
      <button
        type="button"
        onClick={() => handlers.onEditMilestone(m.id)}
        className="text-muted-foreground opacity-0 transition hover:text-primary group-hover:opacity-100"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => handlers.onDeleteMilestone(m.id)}
        className="text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

export function TreeMilestoneList({
  milestones,
  indent = false,
  ...handlers
}: {
  milestones: MilestoneNode[];
  indent?: boolean;
} & MilestoneHandlers) {
  const today = new Date().toISOString().slice(0, 10);
  const { focus, rest } = splitTreeMilestones(milestones, today);
  const [expanded, setExpanded] = useState(false);

  if (focus.length === 0) return null;

  const visible = expanded ? [...focus, ...rest] : focus;
  const canExpand = rest.length > 0;

  return (
    <ul className={cn("space-y-1", indent && "ml-3 border-l border-border/50 pl-3")}>
      {visible.map((m, index) => {
        const isFirst = index === 0;
        const expandSpacer = (
          <span className="h-7 w-7 shrink-0" aria-hidden />
        );
        const expandControl = !canExpand ? null : isFirst ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            title={
              expanded
                ? "Свернуть план"
                : `Показать ещё ${rest.length} ${rest.length === 1 ? "этап" : rest.length < 5 ? "этапа" : "этапов"}`
            }
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </Button>
        ) : (
          expandSpacer
        );

        return (
          <TreeMilestoneRow
            key={m.id}
            milestone={m}
            today={today}
            handlers={handlers}
            expandControl={expandControl}
          />
        );
      })}
    </ul>
  );
}

function TreeFocusGoalCard({
  goal,
  color,
  handlers,
}: {
  goal: FocusGoalNode;
  color: string;
  handlers: FocusHandlers;
}) {
  const label = goal.type === "weekly" ? "неделя" : "месяц";
  const today = new Date().toISOString().slice(0, 10);
  const ms = treeFocusMilestones(goal.milestones, today);

  return (
    <div className="rounded-md border border-dashed border-border/60 bg-muted/10 p-2">
      <div className="flex items-start gap-2">
        <span
          className="mt-1 h-6 w-0.5 shrink-0 rounded-full"
          style={{ background: `hsl(${color})` }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="text-[9px] capitalize">
              {label}
            </Badge>
            <span className="text-sm font-medium">{goal.title}</span>
            {goal.targetDate && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                до {formatDateShort(goal.targetDate)}
              </span>
            )}
          </div>
          <TreeMilestoneList milestones={goal.milestones} indent {...handlers} />
          {ms.length === 0 && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Нет подзадач с датой
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => handlers.onEditGoal(goal.id)}
            title="Редактировать"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-destructive"
            onClick={() => handlers.onDeleteGoal(goal.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TreeHabitsList({
  habits,
  onCompleteHabit,
}: {
  habits: HabitRow[];
  onCompleteHabit?: (habitId: number) => void;
}) {
  if (habits.length === 0) return null;

  return (
    <ul className="ml-3 space-y-1 border-l border-border/50 pl-3">
      {habits.map((h) => (
        <li
          key={h.id}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/30"
        >
          <span
            className="h-6 w-1 shrink-0 rounded-full"
            style={{ background: habitSphereColorCss(h.sphereColor) }}
          />
          <Repeat className="h-3.5 w-3.5 shrink-0 text-primary" />
          <Badge variant="secondary" className="shrink-0 text-[9px]">
            привычка
          </Badge>
          <span className="min-w-0 flex-1">{h.title}</span>
          <span className="text-[11px] text-muted-foreground">
            {formatDaysOfWeek(h.daysOfWeek)} · {h.time}
          </span>
          {h.completedToday ? (
            <Badge className="text-[9px]">сегодня ✓</Badge>
          ) : onCompleteHabit ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7"
              onClick={() => onCompleteHabit(h.id)}
            >
              <CheckCircle2 className="h-3 w-3" />
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Месячные / недельные цели и привычки — всегда после квартальных этапов. */
export function TreeRhythmSection({
  title = "Ритм: месяц, неделя, привычки",
  monthly,
  weekly,
  habits,
  color,
  handlers,
  onCompleteHabit,
}: {
  title?: string;
  monthly: FocusGoalNode[];
  weekly: FocusGoalNode[];
  habits: HabitRow[];
  color: string;
  handlers: FocusHandlers;
  onCompleteHabit?: (habitId: number) => void;
}) {
  const hasContent =
    monthly.length > 0 || weekly.length > 0 || habits.length > 0;
  if (!hasContent) return null;

  return (
    <div className="mt-3 space-y-2 border-t border-border/40 pt-3">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Calendar className="h-3 w-3" />
        {title}
      </p>
      {monthly.map((g) => (
        <TreeFocusGoalCard key={g.id} goal={g} color={color} handlers={handlers} />
      ))}
      {weekly.map((g) => (
        <TreeFocusGoalCard key={g.id} goal={g} color={color} handlers={handlers} />
      ))}
      <TreeHabitsList habits={habits} onCompleteHabit={onCompleteHabit} />
    </div>
  );
}
