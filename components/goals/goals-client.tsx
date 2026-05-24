"use client";

import { useState, useEffect } from "react";

const TABLE_PREVIEW_LIMIT = 5;
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
import {
  Plus,
  Target,
  CheckCircle2,
  Circle,
  AlertCircle,
  Trash2,
  LayoutGrid,
  Pencil,
} from "lucide-react";
import type {
  GoalsPageData,
  SphereTree,
  AnnualGoalNode,
  QuarterlyGoalNode,
  FocusGoalNode,
} from "@/lib/queries/goals";
import { HabitsSection } from "./habits-section";
import { TasksView } from "./tasks-view";
import {
  getNextWeekTasks,
  getThisQuarterTasks,
  getThisWeekTasks,
} from "@/lib/goals/tasks";
import {
  findSphereIdForGoal,
  getAttachPickerData,
  hasAnyParentOption,
  tryAutoPickParentGoalId,
} from "@/lib/goals/goal-attach";
import {
  PickParentGoalDialog,
  type PickParentGoalState,
} from "@/components/goals/pick-parent-goal-dialog";
import { getPeriod } from "@/lib/kpi/periods";
import { addWeeks, endOfMonth, endOfWeek, format } from "date-fns";
import {
  AddGoalTaskMenu,
  type Horizon,
} from "@/components/goals/add-goal-task-menu";
import { cn, formatDate, formatDateShort } from "@/lib/utils";
import { findGoalInData, findMilestoneInData } from "@/lib/goals/find-in-tree";
import {
  milestoneDateBounds,
  type MilestoneDateBounds,
} from "@/lib/goals/milestone-bounds";
import {
  getGoalEditChildren,
  type GoalEditChild,
} from "@/lib/goals/goal-edit-children";
import { isMajorMilestone } from "@/lib/goals/goal-major";
import { weekMilestoneBounds } from "@/lib/goals/week-bounds";
import { GoalEditChildrenPanel } from "./goal-edit-children-panel";
import { ViewModeSwitcher } from "./view-mode-switcher";
import {
  TreeMilestoneList,
  TreeRhythmSection,
} from "./goal-tree-rhythm";
import {
  focusGoalsForParent,
  habitsForGoal,
  habitsForSphere,
  habitsUnlinkedForSphere,
  mergeHabitsById,
  linkedParentIdsForSphere,
  orphanFocusGoals,
} from "@/lib/goals/tree-rhythm";
import type { HabitRow } from "@/lib/queries/habits";
import { useConfirm } from "@/components/confirm-provider";
import { useRefresh } from "@/lib/hooks/use-refresh";
import { useServerProps } from "@/lib/hooks/use-server-props";
import {
  removeGoalFromData,
  removeMilestoneFromData,
  toggleMilestoneInData,
  toggleGoalStatusInData,
} from "@/lib/goals/optimistic";
import {
  treeFocusMilestones,
  userMilestones,
} from "@/lib/goals/milestone-visibility";
import {
  rowsForAnnual,
  rowsForFocusMilestones,
  rowsForQuarterly,
  type TableDeadlineRow,
} from "@/lib/goals/table-rows";

type DialogMode =
  | { kind: "annual"; sphereId: number }
  | { kind: "quarterly"; sphereId: number; parentGoalId?: number }
  | { kind: "weekly"; sphereId: number; weekScope?: WeekScope }
  | { kind: "monthly"; sphereId: number }
  | {
      kind: "milestone";
      sphereId: number;
      goalId?: number;
      isMajor: boolean;
      presetDate?: string;
      allowWeekLink?: boolean;
      defaultTaskLink?: "quarter" | "week";
      bounds?: MilestoneDateBounds;
    }
  | {
      kind: "edit-goal";
      goalId: number;
      goalType: "annual" | "quarterly" | "weekly" | "monthly";
      title: string;
      description: string | null;
      quarter?: number;
      targetDate?: string | null;
      children?: GoalEditChild[];
    }
  | {
      kind: "edit-milestone";
      milestoneId: number;
      title: string;
      description: string | null;
      dueDate: string;
      isMajor: boolean;
    }
  | null;

type ViewMode = "tree" | "table";
type PlanMode = "week" | "quarter" | "goals";
type WeekScope = "this" | "next";

const ALL_TAB = "all";

function GoalStatusButton({
  goalId,
  status,
  onToggle,
  compact,
}: {
  goalId: number;
  status: string;
  onToggle: (id: number, status: string) => void;
  compact?: boolean;
}) {
  const done = status === "done";
  return (
    <Button
      size="sm"
      variant={done ? "secondary" : "outline"}
      onClick={() => onToggle(goalId, status)}
      className={compact ? "h-8" : undefined}
    >
      <CheckCircle2 className={cn("h-3.5 w-3.5", done && "text-zone-green")} />
      {!compact && (done ? " Вернуть" : " Выполнена")}
    </Button>
  );
}

export function GoalsClient({ initial }: { initial: GoalsPageData }) {
  const { refresh } = useRefresh();
  const confirm = useConfirm();
  const [data, setData] = useServerProps(initial);
  const [planMode, setPlanMode] = useState<PlanMode>("week");
  const [weekScope, setWeekScope] = useState<WeekScope>("this");
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);
  const [view, setView] = useState<ViewMode>("tree");
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [pickParent, setPickParent] = useState<PickParentGoalState>(null);

  const today = format(new Date(), "yyyy-MM-dd");
  const weekPeriod = getPeriod("weekly");
  const quarterPeriod = getPeriod("quarterly");
  const nextWeekPeriod = getPeriod(
    "weekly",
    addWeeks(new Date(), 1),
  );
  const weekTasks =
    weekScope === "this" ? getThisWeekTasks(data) : getNextWeekTasks(data);
  const activeWeekPeriod = weekScope === "this" ? weekPeriod : nextWeekPeriod;
  const quarterTasks = getThisQuarterTasks(data);

  function handleHorizon(
    horizon: Horizon,
    sphereId: number,
    parentGoalId?: number,
  ) {
    switch (horizon) {
      case "day":
        openAddTask(sphereId, { presetDate: today });
        break;
      case "week":
        setDialog({ kind: "weekly", sphereId, weekScope: "this" });
        break;
      case "month":
        setDialog({ kind: "monthly", sphereId });
        break;
      case "quarter":
        setDialog({ kind: "quarterly", sphereId, parentGoalId });
        break;
      case "year":
        setDialog({ kind: "annual", sphereId });
        break;
    }
  }

  function openAddTask(sphereId?: number, opts?: { isMajor?: boolean; presetDate?: string }) {
    if (data.spheres.length === 0) return;

    const picker = getAttachPickerData(data, sphereId);
    const fromWeekTab = planMode === "week";
    const weekBounds = fromWeekTab ? weekMilestoneBounds(weekScope) : undefined;
    const preset =
      opts?.presetDate ??
      (planMode === "quarter"
        ? quarterPeriod.end
        : activeWeekPeriod.end);

    const fallbackSphereId = sphereId ?? data.spheres[0]!.id;

    const milestoneDialog = (
      goalId?: number,
      dialogSphereId?: number,
      extra?: { allowWeekLink?: boolean; defaultTaskLink?: "quarter" | "week" },
    ) => ({
      kind: "milestone" as const,
      sphereId: dialogSphereId ?? fallbackSphereId,
      goalId,
      isMajor: opts?.isMajor ?? false,
      presetDate: preset,
      allowWeekLink: extra?.allowWeekLink ?? !goalId,
      defaultTaskLink: extra?.defaultTaskLink,
    });

    const autoParent = tryAutoPickParentGoalId(picker);
    if (autoParent !== null) {
      const gs =
        findSphereIdForGoal(data, autoParent) ?? fallbackSphereId;
      openMilestoneForGoal(gs, autoParent, opts?.isMajor ?? false, {
        boundsOverride: weekBounds,
        presetDate: preset,
      });
      return;
    }

    if (!hasAnyParentOption(picker)) {
      if (fromWeekTab && weekBounds) {
        setDialog({
          kind: "milestone",
          sphereId: fallbackSphereId,
          isMajor: opts?.isMajor ?? false,
          presetDate: weekBounds.defaultDue,
          allowWeekLink: false,
          bounds: weekBounds,
        });
      } else {
        setDialog(
          milestoneDialog(undefined, fallbackSphereId, {
            allowWeekLink: true,
            defaultTaskLink: "week",
          }),
        );
      }
      return;
    }

    setPickParent({
      sphereId,
      presetDate: preset,
      isMajor: opts?.isMajor,
      weekBounds,
      weekScope: fromWeekTab ? weekScope : undefined,
    });
  }

  function openMilestoneForGoal(
    sphereId: number,
    goalId: number,
    isMajor = false,
    opts?: {
      boundsOverride?: MilestoneDateBounds;
      presetDate?: string;
    },
  ) {
    const goal = findGoalInData(data, goalId);
    const quarterBounds = milestoneDateBounds(data.year, goal);
    const bounds = opts?.boundsOverride ?? quarterBounds;
    setDialog({
      kind: "milestone",
      sphereId,
      goalId,
      isMajor,
      allowWeekLink: false,
      presetDate: opts?.presetDate ?? bounds?.defaultDue,
      bounds: bounds ?? undefined,
    });
  }

  function openEditGoal(goalId: number) {
    const g = findGoalInData(data, goalId);
    if (!g) return;
    setDialog({
      kind: "edit-goal",
      goalId: g.goalId,
      goalType: g.goalType,
      title: g.title,
      description: g.description,
      quarter: g.quarter,
      targetDate: g.targetDate,
      children: getGoalEditChildren(data, goalId),
    });
  }

  function openEditMilestone(milestoneId: number) {
    const m = findMilestoneInData(data, milestoneId);
    if (!m) return;
    setDialog({
      kind: "edit-milestone",
      milestoneId: m.id,
      title: m.title,
      description: m.description,
      dueDate: m.dueDate,
      isMajor: m.isMajor,
    });
  }

  async function toggleMilestone(id: number, status: string) {
    const next = status === "done" ? "pending" : "done";
    const snapshot = data;
    setData(toggleMilestoneInData(data, id, next));
    const res = await fetch(`/api/milestones/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) setData(snapshot);
    else refresh();
  }

  async function deleteGoal(id: number) {
    const ok = await confirm({
      title: "Удалить цель?",
      description: "Цель и все её микро-дедлайны будут удалены без возможности восстановить.",
      destructive: true,
      confirmLabel: "Удалить",
    });
    if (!ok) return;
    const snapshot = data;
    setData(removeGoalFromData(data, id));
    const res = await fetch(`/api/goals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      console.error("Delete failed:", await res.text());
      setData(snapshot);
      return;
    }
    refresh();
  }

  async function toggleGoalStatus(id: number, status: string) {
    const next = status === "done" ? "active" : "done";
    const snapshot = data;
    setData(toggleGoalStatusInData(data, id, next));
    const res = await fetch(`/api/goals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) setData(snapshot);
    else refresh();
  }

  async function completeHabitToday(habitId: number) {
    const today = format(new Date(), "yyyy-MM-dd");
    await fetch(`/api/habits/${habitId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledDate: today }),
    });
    refresh();
  }

  async function deleteMilestone(id: number) {
    const ok = await confirm({
      title: "Удалить дедлайн?",
      destructive: true,
      confirmLabel: "Удалить",
    });
    if (!ok) return;
    const snapshot = data;
    setData(removeMilestoneFromData(data, id));
    const res = await fetch(`/api/milestones/${id}`, { method: "DELETE" });
    if (!res.ok) {
      console.error("Delete failed:", await res.text());
      setData(snapshot);
      return;
    }
    refresh();
  }

  return (
    <div className="space-y-4">
      <HabitsSection
        habits={data.habits}
        spheres={data.spheres}
        showList={planMode !== "goals" || view === "table"}
      />

      <Tabs value={planMode} onValueChange={(v) => setPlanMode(v as PlanMode)}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="week">Эта неделя · задачи</TabsTrigger>
          <TabsTrigger value="quarter">Этот квартал</TabsTrigger>
          <TabsTrigger value="goals">Цели (год / квартал)</TabsTrigger>
        </TabsList>
      </Tabs>

      {planMode === "week" && (
        <>
          <Tabs
            value={weekScope}
            onValueChange={(v) => setWeekScope(v as WeekScope)}
          >
            <TabsList>
              <TabsTrigger value="this">Эта неделя</TabsTrigger>
              <TabsTrigger value="next">Следующая неделя</TabsTrigger>
            </TabsList>
          </Tabs>
          <TasksView
            title={`Задачи · ${activeWeekPeriod.label}`}
            subtitle={`${activeWeekPeriod.start} — ${activeWeekPeriod.end}`}
            tasks={weekTasks}
            today={today}
            emptyHint={
              weekScope === "this"
                ? "Здесь задачи с дедлайном на эту неделю (в т.ч. подзадачи квартала). На следующей неделе — во вкладке «Следующая неделя»."
                : "Подзадачи с дедлайном на следующую календарную неделю (пн–вс)."
            }
            onToggle={toggleMilestone}
            onDelete={deleteMilestone}
            onAddTask={() =>
              openAddTask(undefined, { presetDate: activeWeekPeriod.end })
            }
          />
        </>
      )}

      {planMode === "quarter" && (
        <TasksView
          title={`Задачи на квартал ${quarterPeriod.label}`}
          subtitle={`${quarterPeriod.start} — ${quarterPeriod.end}`}
          tasks={quarterTasks}
          today={today}
          emptyHint="Разбейте квартальные цели на задачи с датами внутри квартала"
          onToggle={toggleMilestone}
          onDelete={deleteMilestone}
          onAddTask={() => openAddTask(undefined, { presetDate: quarterPeriod.end })}
        />
      )}

      {planMode === "goals" && (
      <>
      <div className="flex items-center justify-between gap-2">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-card p-1">
            <TabsTrigger value={ALL_TAB} className="gap-2">
              <LayoutGrid className="h-3.5 w-3.5" />
              Все сферы
            </TabsTrigger>
            {data.spheres.map((s) => (
              <TabsTrigger key={s.id} value={String(s.id)} className="gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: `hsl(${s.color})` }}
                />
                {s.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <ViewModeSwitcher view={view} onChange={setView} />
      </div>

      {activeTab === ALL_TAB ? (
        <AllSpheresView
          spheres={data.spheres}
          habits={data.habits}
          year={data.year}
          view={view}
          onHorizon={handleHorizon}
          onEditGoal={openEditGoal}
          onEditMilestone={openEditMilestone}
          onAddStage={(sphereId, goalId) =>
            openMilestoneForGoal(sphereId, goalId)
          }
          onToggleMilestone={toggleMilestone}
          onToggleGoalStatus={toggleGoalStatus}
          onDeleteGoal={deleteGoal}
          onDeleteMilestone={deleteMilestone}
          onCompleteHabit={completeHabitToday}
        />
      ) : (
        data.spheres
          .filter((s) => String(s.id) === activeTab)
          .map((s) =>
            view === "table" ? (
              <SphereTable
                key={s.id}
                sphere={s}
                year={data.year}
                onHorizon={(h, parentId) => handleHorizon(h, s.id, parentId)}
                onEditGoal={openEditGoal}
                onEditMilestone={openEditMilestone}
                onAddStage={(goalId) =>
                  openMilestoneForGoal(s.id, goalId)
                }
                onToggleMilestone={toggleMilestone}
                onToggleGoalStatus={toggleGoalStatus}
                onDeleteGoal={deleteGoal}
                onDeleteMilestone={deleteMilestone}
              />
            ) : (
              <SphereView
                key={s.id}
                sphere={s}
                habits={data.habits}
                year={data.year}
                onHorizon={(h, parentId) => handleHorizon(h, s.id, parentId)}
                onEditGoal={openEditGoal}
                onEditMilestone={openEditMilestone}
                onAddStage={(goalId) =>
                  openMilestoneForGoal(s.id, goalId)
                }
                onToggleMilestone={toggleMilestone}
                onToggleGoalStatus={toggleGoalStatus}
                onDeleteGoal={deleteGoal}
                onDeleteMilestone={deleteMilestone}
                onCompleteHabit={completeHabitToday}
              />
            ),
          )
      )}
      </>
      )}

      <PickParentGoalDialog
        data={data}
        state={pickParent}
        onClose={() => setPickParent(null)}
        onPickGoal={(goalId) => {
          if (!pickParent) return;
          const gs =
            findSphereIdForGoal(data, goalId) ??
            pickParent.sphereId ??
            data.spheres[0]?.id;
          if (!gs) return;
          openMilestoneForGoal(gs, goalId, pickParent.isMajor ?? false, {
            boundsOverride: pickParent.weekBounds,
            presetDate: pickParent.presetDate,
          });
          setPickParent(null);
        }}
        onPickWeekOnly={() => {
          if (!pickParent) return;
          const gs = pickParent.sphereId ?? data.spheres[0]?.id;
          if (!gs) return;
          if (pickParent.weekBounds) {
            setDialog({
              kind: "milestone",
              sphereId: gs,
              isMajor: pickParent.isMajor ?? false,
              presetDate: pickParent.weekBounds.defaultDue,
              allowWeekLink: false,
              bounds: pickParent.weekBounds,
            });
          } else {
            setDialog({
              kind: "weekly",
              sphereId: gs,
              weekScope: pickParent.weekScope ?? "this",
            });
          }
          setPickParent(null);
        }}
      />

      <CreateDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onCreated={() => {
          setDialog(null);
          refresh();
        }}
        year={data.year}
      />
    </div>
  );
}

function AllSpheresView({
  spheres,
  habits,
  year,
  view,
  onHorizon,
  onEditGoal,
  onEditMilestone,
  onAddStage,
  onToggleMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
  onDeleteMilestone,
  onCompleteHabit,
}: {
  spheres: SphereTree[];
  habits: HabitRow[];
  year: number;
  view: ViewMode;
  onHorizon: (horizon: Horizon, sphereId: number, parentGoalId?: number) => void;
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
  onAddStage: (sphereId: number, goalId: number) => void;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
  onCompleteHabit: (habitId: number) => void;
}) {
  const empty = spheres.every(
    (s) =>
      s.annuals.length === 0 &&
      s.orphanQuarterlies.length === 0 &&
      s.weeklyGoals.length === 0 &&
      s.monthlyGoals.length === 0,
  );

  if (empty) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Target className="h-10 w-10 text-muted-foreground" />
          <div>
            <p className="font-medium">У вас пока нет ни одной цели</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Откройте вкладку любой сферы и нажмите «Годовая цель», чтобы начать.
              Можно начать с одной — добавите остальные по мере прогресса.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {spheres
        .filter(
          (s) =>
            s.annuals.length > 0 ||
            s.orphanQuarterlies.length > 0 ||
            s.weeklyGoals.length > 0 ||
            s.monthlyGoals.length > 0,
        )
        .map((s) =>
          view === "table" ? (
            <SphereTable
              key={s.id}
              sphere={s}
              year={year}
              onHorizon={(h, parentId) => onHorizon(h, s.id, parentId)}
              onEditGoal={onEditGoal}
              onEditMilestone={onEditMilestone}
              onAddStage={(goalId) => onAddStage(s.id, goalId)}
              onToggleMilestone={onToggleMilestone}
              onToggleGoalStatus={onToggleGoalStatus}
              onDeleteGoal={onDeleteGoal}
              onDeleteMilestone={onDeleteMilestone}
            />
          ) : (
            <SphereView
              key={s.id}
              sphere={s}
              habits={habits}
              year={year}
              onHorizon={(h, parentId) => onHorizon(h, s.id, parentId)}
              onEditGoal={onEditGoal}
              onEditMilestone={onEditMilestone}
              onAddStage={(goalId) => onAddStage(s.id, goalId)}
              onToggleMilestone={onToggleMilestone}
              onToggleGoalStatus={onToggleGoalStatus}
              onDeleteGoal={onDeleteGoal}
              onDeleteMilestone={onDeleteMilestone}
              onCompleteHabit={onCompleteHabit}
            />
          ),
        )}
    </div>
  );
}

function SphereTable({
  sphere,
  year,
  onHorizon,
  onEditGoal,
  onEditMilestone,
  onAddStage,
  onToggleMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
  onDeleteMilestone,
}: {
  sphere: SphereTree;
  year: number;
  onHorizon: (horizon: Horizon, parentGoalId?: number) => void;
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
  onAddStage: (goalId: number) => void;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
}) {
  const allQuarterly = [
    ...sphere.annuals.flatMap((a) =>
      a.quarterlies.map((q) => ({ ...q, parent: a.title })),
    ),
    ...sphere.orphanQuarterlies.map((q) => ({ ...q, parent: null as string | null })),
  ].sort((a, b) => a.quarter - b.quarter);

  const quarterlyRows = allQuarterly.flatMap((q) => rowsForQuarterly(q));
  const hasQuarterlyGoals = allQuarterly.length > 0;

  const focusRows: TableDeadlineRow[] = [
    ...sphere.weeklyGoals.flatMap((g) =>
      rowsForFocusMilestones(g.milestones, g.title, "неделя", 0),
    ),
    ...sphere.monthlyGoals.flatMap((g) =>
      rowsForFocusMilestones(g.milestones, g.title, "месяц", -1),
    ),
  ];

  const annualRows: TableDeadlineRow[] = hasQuarterlyGoals
    ? []
    : sphere.annuals.flatMap((a) => rowsForAnnual(a));

  const allRows: TableDeadlineRow[] = [
    ...quarterlyRows,
    ...annualRows,
    ...focusRows,
  ].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const planned = allRows.filter((m) => m.status !== "done");
  const done = [...allRows]
    .filter((m) => m.status === "done")
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Card className="border-l-4" style={{ borderLeftColor: `hsl(${sphere.color})` }}>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="h-8 w-8 rounded-lg"
            style={{ background: `hsl(${sphere.color})` }}
          />
          <div>
            <CardTitle>{sphere.name}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {year} · {planned.length} в работе · {done.length} закрыто
            </p>
          </div>
        </div>
        <AddGoalTaskMenu onPick={(h) => onHorizon(h)} />
      </CardHeader>
      <CardContent className="space-y-4">
        {(sphere.weeklyGoals.length > 0 || sphere.monthlyGoals.length > 0) && (
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Фокус периода
            </p>
            {[...sphere.weeklyGoals, ...sphere.monthlyGoals].map((g) => (
              <div
                key={g.id}
                className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm"
              >
                <Badge variant="secondary" className="text-[10px]">
                  {g.type === "weekly" ? "неделя" : "месяц"}
                </Badge>
                <span className="flex-1 font-medium">{g.title}</span>
                {g.targetDate && (
                  <span className="text-xs text-muted-foreground">до {g.targetDate}</span>
                )}
                <GoalStatusButton
                  goalId={g.id}
                  status={g.status}
                  onToggle={onToggleGoalStatus}
                  compact
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => onEditGoal(g.id)}
                  title="Редактировать"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => onDeleteGoal(g.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {sphere.annuals.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Годовые цели
            </p>
            {sphere.annuals.map((a) => (
              <div
                key={a.id}
                className="flex items-start gap-3 rounded-lg border border-border bg-background/40 p-3"
              >
                <div className="flex-1">
                  <p className="font-medium">{a.title}</p>
                  {a.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {a.description}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {a.quarterlies.length} квартальных целей
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onHorizon("quarter", a.id)}
                >
                  <Plus className="h-3.5 w-3.5" /> Q
                </Button>
                <GoalStatusButton
                  goalId={a.id}
                  status={a.status}
                  onToggle={onToggleGoalStatus}
                  compact
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => onEditGoal(a.id)}
                  title="Редактировать"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  onClick={() => onDeleteGoal(a.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ColumnList
            title="Что задумано"
            count={planned.length}
            empty="Все запланированные дедлайны закрыты"
            items={planned}
            previewLimit={TABLE_PREVIEW_LIMIT}
            today={today}
            isDoneColumn={false}
            onToggleMilestone={onToggleMilestone}
            onToggleGoal={onToggleGoalStatus}
            onDeleteMilestone={onDeleteMilestone}
            onDeleteGoal={onDeleteGoal}
            onEditGoal={onEditGoal}
            onEditMilestone={onEditMilestone}
          />
          <ColumnList
            title="Что сделано"
            count={done.length}
            empty="Здесь будут отметки о выполнении"
            items={done}
            previewLimit={TABLE_PREVIEW_LIMIT}
            today={today}
            isDoneColumn={true}
            onToggleMilestone={onToggleMilestone}
            onToggleGoal={onToggleGoalStatus}
            onDeleteMilestone={onDeleteMilestone}
            onDeleteGoal={onDeleteGoal}
            onEditGoal={onEditGoal}
            onEditMilestone={onEditMilestone}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function ColumnList({
  title,
  count,
  empty,
  items,
  previewLimit = 5,
  today,
  isDoneColumn,
  onToggleMilestone,
  onToggleGoal,
  onDeleteMilestone,
  onDeleteGoal,
  onEditGoal,
  onEditMilestone,
}: {
  title: string;
  count: number;
  empty: string;
  items: TableDeadlineRow[];
  previewLimit?: number;
  today: string;
  isDoneColumn: boolean;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoal: (id: number, status: string) => void;
  onDeleteMilestone: (id: number) => void;
  onDeleteGoal: (id: number) => void;
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = items.length > previewLimit;
  const visible = expanded || !canCollapse ? items : items.slice(0, previewLimit);
  const hiddenCount = Math.max(0, items.length - previewLimit);

  return (
    <div className="rounded-lg border border-border bg-background/40">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Badge variant="secondary" className="text-[10px]">
          {count}
        </Badge>
      </div>
      {items.length === 0 ? (
        <p className="px-3 py-6 text-center text-xs text-muted-foreground">{empty}</p>
      ) : (
        <>
          <ul className="divide-y divide-border">
            {visible.map((m) => {
              const overdue = !isDoneColumn && m.dueDate < today;
              const rowKey = `${m.kind}-${m.id}`;
              return (
                <li
                  key={rowKey}
                  className={cn(
                    "group flex items-center gap-2 px-3 py-2 text-sm",
                    overdue && "bg-zone-red-soft/40",
                  )}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 shrink-0 gap-1 px-2"
                    onClick={() =>
                      m.kind === "quarterly"
                        ? onToggleGoal(m.id, m.status === "done" ? "done" : "active")
                        : onToggleMilestone(m.id, m.status)
                    }
                    title={isDoneColumn ? "Вернуть в работу" : "Отметить выполненным"}
                  >
                    {isDoneColumn ? (
                      <CheckCircle2 className="h-4 w-4 text-zone-green" />
                    ) : overdue ? (
                      <AlertCircle className="h-4 w-4 text-zone-red" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                    {!isDoneColumn && (
                      <span className="text-[11px]">Готово</span>
                    )}
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate",
                        isDoneColumn && "line-through text-muted-foreground",
                      )}
                    >
                      {m.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{m.label}</p>
                  </div>
                  {m.kind === "quarterly" && (
                    <Badge variant="secondary" className="text-[10px]">
                      Q{m.quarter}
                    </Badge>
                  )}
                  {(m.kind === "quarterly" ||
                    (m.kind === "milestone" && m.isMajor)) && (
                    <Badge variant="outline" className="text-[10px]">
                      крупная
                    </Badge>
                  )}
                  <span
                    className={cn(
                      "shrink-0 whitespace-nowrap text-right text-xs tabular-nums",
                      overdue ? "font-medium text-zone-red" : "text-muted-foreground",
                    )}
                  >
                    {formatDateShort(m.dueDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      m.kind === "quarterly"
                        ? onEditGoal(m.id)
                        : onEditMilestone(m.id)
                    }
                    className="text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-primary"
                    title="Редактировать"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      m.kind === "quarterly"
                        ? onDeleteGoal(m.id)
                        : onDeleteMilestone(m.id)
                    }
                    className="text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
          {canCollapse && (
            <div className="border-t border-border px-3 py-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-full text-xs text-muted-foreground"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded
                  ? "Свернуть список"
                  : `Показать ещё ${hiddenCount} ${hiddenCount === 1 ? "задачу" : hiddenCount < 5 ? "задачи" : "задач"}`}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SphereView({
  sphere,
  habits,
  year,
  onHorizon,
  onEditGoal,
  onEditMilestone,
  onAddStage,
  onToggleMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
  onDeleteMilestone,
  onCompleteHabit,
}: {
  sphere: SphereTree;
  habits: HabitRow[];
  year: number;
  onHorizon: (horizon: Horizon, parentGoalId?: number) => void;
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
  onAddStage: (goalId: number) => void;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
  onCompleteHabit: (habitId: number) => void;
}) {
  const allSphereHabits = habitsForSphere(habits, sphere.id);
  const unlinkedSphereHabits = habitsUnlinkedForSphere(habits, sphere.id);
  const annualIds = sphere.annuals.map((a) => a.id);
  const quarterlyIds = [
    ...sphere.annuals.flatMap((a) => a.quarterlies.map((q) => q.id)),
    ...sphere.orphanQuarterlies.map((q) => q.id),
  ];
  const linkedParents = linkedParentIdsForSphere(annualIds, quarterlyIds);
  const orphanFocus = orphanFocusGoals(
    sphere.weeklyGoals,
    sphere.monthlyGoals,
    linkedParents,
  );
  const rhythmHandlers = {
    onEditGoal,
    onEditMilestone,
    onToggleMilestone,
    onToggleGoalStatus,
    onDeleteGoal,
    onDeleteMilestone,
  };

  const empty =
    sphere.annuals.length === 0 &&
    sphere.orphanQuarterlies.length === 0 &&
    sphere.weeklyGoals.length === 0 &&
    sphere.monthlyGoals.length === 0 &&
    allSphereHabits.length === 0 && unlinkedSphereHabits.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className="h-8 w-8 rounded-lg"
            style={{ background: `hsl(${sphere.color})` }}
          />
          <div>
            <h2 className="text-lg font-semibold">{sphere.name}</h2>
            <p className="text-xs text-muted-foreground">
              План на {year}: {sphere.annuals.length} годовых · {sphere.annuals.flatMap((a) => a.quarterlies).length + sphere.orphanQuarterlies.length} квартальных
            </p>
          </div>
        </div>
        <AddGoalTaskMenu onPick={(h) => onHorizon(h)} />
      </div>

      {empty && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Target className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="font-medium">Здесь пока пусто</p>
              <p className="text-sm text-muted-foreground">
                Начните с годовой цели — потом разбейте её на квартальные и микро-дедлайны.
              </p>
            </div>
            <AddGoalTaskMenu onPick={(h) => onHorizon(h)} />
          </CardContent>
        </Card>
      )}

      {sphere.annuals.map((a) => (
        <AnnualCard
          key={a.id}
          annual={a}
          color={sphere.color}
          sphereWeekly={sphere.weeklyGoals}
          sphereMonthly={sphere.monthlyGoals}
          extraMonthly={
            sphere.annuals.length === 1 ? orphanFocus.monthly : []
          }
          extraWeekly={
            sphere.annuals.length === 1 ? orphanFocus.weekly : []
          }
          sphereHabits={
            sphere.annuals.length === 1 ? unlinkedSphereHabits : []
          }
          allHabits={allSphereHabits}
          onAddQuarterly={() => onHorizon("quarter", a.id)}
          onEditGoal={onEditGoal}
          onEditMilestone={onEditMilestone}
          onAddStage={onAddStage}
          onToggleMilestone={onToggleMilestone}
          onToggleGoalStatus={onToggleGoalStatus}
          onDeleteGoal={onDeleteGoal}
          onDeleteMilestone={onDeleteMilestone}
          onCompleteHabit={onCompleteHabit}
        />
      ))}

      {sphere.orphanQuarterlies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Квартальные без родительской годовой
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sphere.orphanQuarterlies.map((q) => (
              <QuarterlyBlock
                key={q.id}
                quarterly={q}
                color={sphere.color}
                sphereWeekly={sphere.weeklyGoals}
                sphereMonthly={sphere.monthlyGoals}
                quarterHabits={habitsForGoal(allSphereHabits, q.id)}
                onEditGoal={onEditGoal}
                onEditMilestone={onEditMilestone}
                onAddStage={() => onAddStage(q.id)}
                onToggleMilestone={onToggleMilestone}
                onToggleGoalStatus={onToggleGoalStatus}
                onDeleteGoal={onDeleteGoal}
                onDeleteMilestone={onDeleteMilestone}
                onCompleteHabit={onCompleteHabit}
              />
            ))}
          </CardContent>
        </Card>
      )}

      {sphere.annuals.length !== 1 &&
        (orphanFocus.monthly.length > 0 || orphanFocus.weekly.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Месячные и недельные без привязки к кварталу
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TreeRhythmSection
              title="Фокус сферы"
              monthly={orphanFocus.monthly}
              weekly={orphanFocus.weekly}
              habits={[]}
              color={sphere.color}
              handlers={rhythmHandlers}
            />
          </CardContent>
        </Card>
      )}

      {sphere.annuals.length !== 1 && unlinkedSphereHabits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Привычки сферы
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TreeRhythmSection
              title="Регулярные действия"
              monthly={[]}
              weekly={[]}
              habits={unlinkedSphereHabits}
              color={sphere.color}
              handlers={rhythmHandlers}
              onCompleteHabit={onCompleteHabit}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AnnualCard({
  annual,
  color,
  sphereWeekly,
  sphereMonthly,
  extraMonthly,
  extraWeekly,
  sphereHabits,
  allHabits,
  onAddQuarterly,
  onEditGoal,
  onEditMilestone,
  onAddStage,
  onToggleMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
  onDeleteMilestone,
  onCompleteHabit,
}: {
  annual: AnnualGoalNode;
  color: string;
  sphereWeekly: FocusGoalNode[];
  sphereMonthly: FocusGoalNode[];
  extraMonthly: FocusGoalNode[];
  extraWeekly: FocusGoalNode[];
  sphereHabits: HabitRow[];
  allHabits: HabitRow[];
  onAddQuarterly: () => void;
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
  onAddStage: (goalId: number) => void;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
  onCompleteHabit: (habitId: number) => void;
}) {
  const rhythmHandlers = {
    onEditGoal,
    onEditMilestone,
    onToggleMilestone,
    onToggleGoalStatus,
    onDeleteGoal,
    onDeleteMilestone,
  };
  const monthlyForAnnual = [
    ...focusGoalsForParent(sphereMonthly, annual.id, "monthly"),
    ...extraMonthly,
  ];
  const weeklyForAnnual = [
    ...focusGoalsForParent(sphereWeekly, annual.id, "weekly"),
    ...extraWeekly,
  ];
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const annualStages = treeFocusMilestones(annual.milestones, todayIso);
  const annualHabits = habitsForGoal(allHabits, annual.id);
  const totalProgress = annual.progress;

  return (
    <Card className="border-l-4" style={{ borderLeftColor: `hsl(${color})` }}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg">{annual.title}</CardTitle>
              <Badge variant="outline" className="text-[10px]">
                крупная
              </Badge>
            </div>
            {annual.description && (
              <p className="mt-1 text-sm text-muted-foreground">{annual.description}</p>
            )}
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Прогресс года</span>
                <span className="tabular-nums">{totalProgress}%</span>
              </div>
              <Progress value={totalProgress} className="mt-1" />
              <p className="mt-1.5 text-[10px] text-muted-foreground">
                Этапы и привязанные задачи (неделя/месяц/квартал): выполнено ÷ всего
                в плане. Привычки отдельно, в процент не входят.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-start gap-1">
            <Badge variant="outline">{annual.year}</Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={onAddQuarterly}
              title="Добавить квартальную цель"
            >
              <Plus className="h-3.5 w-3.5" /> Q
            </Button>
            <GoalStatusButton
              goalId={annual.id}
              status={annual.status}
              onToggle={onToggleGoalStatus}
              compact
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onEditGoal(annual.id)}
              title="Редактировать"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDeleteGoal(annual.id)}
              className="text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      {annual.quarterlies.length > 0 && (
        <CardContent className="space-y-3 pt-0">
          {annual.quarterlies.map((q) => (
            <QuarterlyBlock
              key={q.id}
              quarterly={q}
              color={color}
              sphereWeekly={sphereWeekly}
              sphereMonthly={sphereMonthly}
              quarterHabits={habitsForGoal(allHabits, q.id)}
              onEditGoal={onEditGoal}
              onEditMilestone={onEditMilestone}
              onAddStage={() => onAddStage(q.id)}
              onToggleMilestone={onToggleMilestone}
              onToggleGoalStatus={onToggleGoalStatus}
              onDeleteGoal={onDeleteGoal}
              onDeleteMilestone={onDeleteMilestone}
              onCompleteHabit={onCompleteHabit}
            />
          ))}
        </CardContent>
      )}
      {(annualStages.length > 0 ||
        monthlyForAnnual.length > 0 ||
        weeklyForAnnual.length > 0 ||
        annualHabits.length > 0 ||
        sphereHabits.length > 0) && (
        <CardContent className="space-y-3 border-t border-border/40 pt-4">
          {annualStages.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Этапы года
              </p>
              <TreeMilestoneList
                milestones={annual.milestones}
                onToggleMilestone={onToggleMilestone}
                onEditMilestone={onEditMilestone}
                onDeleteMilestone={onDeleteMilestone}
              />
            </div>
          )}
          <TreeRhythmSection
            monthly={monthlyForAnnual}
            weekly={weeklyForAnnual}
            habits={mergeHabitsById(annualHabits, sphereHabits)}
            color={color}
            handlers={rhythmHandlers}
            onCompleteHabit={onCompleteHabit}
          />
        </CardContent>
      )}
    </Card>
  );
}

function QuarterlyBlock({
  quarterly,
  color,
  sphereWeekly,
  sphereMonthly,
  quarterHabits,
  onEditGoal,
  onEditMilestone,
  onAddStage,
  onToggleMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
  onDeleteMilestone,
  onCompleteHabit,
}: {
  quarterly: QuarterlyGoalNode;
  color: string;
  sphereWeekly: FocusGoalNode[];
  sphereMonthly: FocusGoalNode[];
  quarterHabits: HabitRow[];
  onEditGoal: (goalId: number) => void;
  onEditMilestone: (milestoneId: number) => void;
  onAddStage: () => void;
  onToggleMilestone: (id: number, status: string) => void;
  onToggleGoalStatus: (id: number, status: string) => void;
  onDeleteGoal: (id: number) => void;
  onDeleteMilestone: (id: number) => void;
  onCompleteHabit: (habitId: number) => void;
}) {
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const allTasks = userMilestones(quarterly.milestones);
  const focusTasks = treeFocusMilestones(quarterly.milestones, todayIso);
  const doneTasks = allTasks.filter((m) => m.status === "done").length;
  const monthlyForQ = focusGoalsForParent(sphereMonthly, quarterly.id, "monthly");
  const weeklyForQ = focusGoalsForParent(sphereWeekly, quarterly.id, "weekly");
  const rhythmHandlers = {
    onEditGoal,
    onEditMilestone,
    onToggleMilestone,
    onToggleGoalStatus,
    onDeleteGoal,
    onDeleteMilestone,
  };

  return (
    <div className="rounded-lg border border-border/50 bg-background/40 p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[10px]">
              Q{quarterly.quarter}
            </Badge>
            <Badge variant="outline" className="text-[10px]">
              крупная
            </Badge>
            <h3 className="truncate font-medium">{quarterly.title}</h3>
          </div>
          {quarterly.description && (
            <p className="mt-1 text-xs text-muted-foreground">{quarterly.description}</p>
          )}
          {quarterly.targetDate && (
            <p className="mt-1 text-xs text-muted-foreground">
              Дедлайн квартала: {formatDate(quarterly.targetDate)}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden text-right text-xs text-muted-foreground sm:block">
            <p className="tabular-nums">{quarterly.progress}%</p>
            {allTasks.length > 0 && (
              <p>
                {doneTasks}/{allTasks.length}
              </p>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={onAddStage}>
            <Plus className="h-3.5 w-3.5" /> Этап
          </Button>
          <GoalStatusButton
            goalId={quarterly.id}
            status={quarterly.status}
            onToggle={onToggleGoalStatus}
            compact
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEditGoal(quarterly.id)}
            title="Редактировать"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDeleteGoal(quarterly.id)}
            className="text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <Progress value={quarterly.progress} className="mb-3 h-1.5" />
      {focusTasks.length > 0 && (
        <div className="mb-1">
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {focusTasks[0]?.dueDate === todayIso
              ? "Фокус на сегодня"
              : "Следующий шаг"}
          </p>
          <TreeMilestoneList
            milestones={quarterly.milestones}
            onToggleMilestone={onToggleMilestone}
            onEditMilestone={onEditMilestone}
            onDeleteMilestone={onDeleteMilestone}
          />
        </div>
      )}
      <TreeRhythmSection
        monthly={monthlyForQ}
        weekly={weeklyForQ}
        habits={quarterHabits}
        color={color}
        handlers={rhythmHandlers}
        onCompleteHabit={onCompleteHabit}
      />
    </div>
  );
}

function CreateDialog({
  mode,
  onClose,
  onCreated,
  year,
}: {
  mode: DialogMode;
  onClose: () => void;
  onCreated: () => void;
  year: number;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [quarter, setQuarter] = useState<string>(
    String(Math.floor(new Date().getMonth() / 3) + 1),
  );
  const [dueDate, setDueDate] = useState<string>(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [taskLink, setTaskLink] = useState<"quarter" | "week">("quarter");
  const [weekLinkScope, setWeekLinkScope] = useState<WeekScope>("this");
  const [weeklyScope, setWeeklyScope] = useState<WeekScope>("this");
  const [isMajor, setIsMajor] = useState(false);
  const [childRows, setChildRows] = useState<GoalEditChild[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const isEdit =
    mode?.kind === "edit-goal" || mode?.kind === "edit-milestone";

  useEffect(() => {
    if (!mode) return;
    if (mode.kind === "edit-goal") {
      setTitle(mode.title);
      setDescription(mode.description ?? "");
      if (mode.quarter) setQuarter(String(mode.quarter));
      if (mode.targetDate) setDueDate(mode.targetDate);
      setChildRows(mode.children?.map((c) => ({ ...c })) ?? []);
      return;
    }
    if (mode.kind === "edit-milestone") {
      setTitle(mode.title);
      setDescription(mode.description ?? "");
      setDueDate(mode.dueDate);
      setIsMajor(mode.isMajor);
      setChildRows([]);
      return;
    }
    setTitle("");
    setDescription("");
    setChildRows([]);
    setTaskLink(
      mode.kind === "milestone" ? (mode.defaultTaskLink ?? "quarter") : "quarter",
    );
    setWeekLinkScope("this");
    setIsMajor(false);
    if (mode.kind === "milestone") {
      setDueDate(
        mode.bounds?.defaultDue ??
          mode.presetDate ??
          format(new Date(), "yyyy-MM-dd"),
      );
    } else if (mode.kind === "weekly") {
      setWeeklyScope(mode.weekScope ?? "this");
      const ref =
        mode.weekScope === "next" ? addWeeks(new Date(), 1) : new Date();
      setDueDate(
        format(endOfWeek(ref, { weekStartsOn: 1 }), "yyyy-MM-dd"),
      );
    } else if (mode.kind === "monthly") {
      setDueDate(format(endOfMonth(new Date()), "yyyy-MM-dd"));
    }
  }, [mode]);

  useEffect(() => {
    if (mode?.kind === "weekly") {
      const ref = weeklyScope === "next" ? addWeeks(new Date(), 1) : new Date();
      setDueDate(format(endOfWeek(ref, { weekStartsOn: 1 }), "yyyy-MM-dd"));
    }
  }, [weeklyScope, mode?.kind]);

  useEffect(() => {
    if (mode?.kind === "milestone" && mode.allowWeekLink && !mode.goalId) {
      const ref = weekLinkScope === "next" ? addWeeks(new Date(), 1) : new Date();
      setDueDate(getPeriod("weekly", ref).end);
    }
  }, [weekLinkScope, mode]);

  if (!mode) return null;

  async function submit() {
    if (!title.trim() || !mode) return;
    setSubmitting(true);

    if (mode.kind === "edit-goal") {
      const body: Record<string, unknown> = {
        title,
        description: description || null,
      };
      if (mode.goalType === "quarterly") {
        body.quarter = parseInt(quarter, 10);
      }
      if (
        mode.goalType === "weekly" ||
        mode.goalType === "monthly"
      ) {
        body.targetDate = dueDate;
      }
      await fetch(`/api/goals/${mode.goalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      for (const c of childRows) {
        if (c.kind === "quarterly") {
          await fetch(`/api/goals/${c.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: c.title,
              description: c.description,
              quarter: c.quarter,
            }),
          });
        } else {
          await fetch(`/api/milestones/${c.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: c.title,
              description: c.description,
              dueDate: c.dueDate,
              isMajor: c.isMajor,
            }),
          });
        }
      }
    } else if (mode.kind === "edit-milestone") {
      await fetch(`/api/milestones/${mode.milestoneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || null,
          dueDate,
          isMajor,
        }),
      });
    } else if (mode.kind === "annual") {
      await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sphereId: mode.sphereId,
          title,
          description,
          type: "annual",
          year,
        }),
      });
    } else if (mode.kind === "quarterly") {
      await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sphereId: mode.sphereId,
          title,
          description,
          type: "quarterly",
          year,
          quarter: parseInt(quarter, 10),
          parentGoalId: mode.parentGoalId,
        }),
      });
    } else if (mode.kind === "weekly") {
      await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sphereId: mode.sphereId,
          title,
          description,
          type: "weekly",
          year,
          targetDate: dueDate,
        }),
      });
    } else if (mode.kind === "monthly") {
      await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sphereId: mode.sphereId,
          title,
          description,
          type: "monthly",
          year,
          targetDate: dueDate,
        }),
      });
    } else if (mode.kind === "milestone") {
      if (mode.goalId) {
        await fetch("/api/milestones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goalId: mode.goalId,
            title,
            description,
            dueDate,
            isMajor,
          }),
        });
      } else if (mode.allowWeekLink) {
        const ref =
          weekLinkScope === "next" ? addWeeks(new Date(), 1) : new Date();
        const weekEnd = getPeriod("weekly", ref).end;
        await fetch("/api/goals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sphereId: mode.sphereId,
            title,
            description,
            type: "weekly",
            year,
            targetDate: weekEnd,
          }),
        });
      }
    }

    setTitle("");
    setDescription("");
    setSubmitting(false);
    onCreated();
  }

  const dialogTitle = (() => {
    switch (mode.kind) {
      case "annual":
        return "Новая годовая цель";
      case "quarterly":
        return "Новая квартальная цель";
      case "weekly":
        return "Цель на неделю";
      case "monthly":
        return "Цель на этот месяц";
      case "milestone":
        return isMajor ? "Крупный этап" : "Подзадача";
      case "edit-goal":
        return "Редактировать цель";
      case "edit-milestone":
        return "Редактировать задачу";
      default:
        return "";
    }
  })();

  const todayIso = format(new Date(), "yyyy-MM-dd");
  const weekEndIso = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const monthEndIso = format(endOfMonth(new Date()), "yyyy-MM-dd");

  return (
    <Dialog open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Название</Label>
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Пробежать полумарафон"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Описание (необязательно)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1"
            />
          </div>
          {mode.kind === "edit-goal" &&
            (mode.goalType === "annual" || mode.goalType === "quarterly") && (
            <GoalEditChildrenPanel
              children={childRows}
              onChange={setChildRows}
              parentType={mode.goalType === "annual" ? "annual" : "quarterly"}
            />
          )}

          {(mode.kind === "quarterly" ||
            (mode.kind === "edit-goal" && mode.goalType === "quarterly")) && (
            <div>
              <Label>Квартал</Label>
              <Select value={quarter} onValueChange={setQuarter}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Q1 (янв–март)</SelectItem>
                  <SelectItem value="2">Q2 (апр–июнь)</SelectItem>
                  <SelectItem value="3">Q3 (июль–сент)</SelectItem>
                  <SelectItem value="4">Q4 (окт–дек)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {mode.kind === "milestone" && mode.goalId && (
            <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              {mode.bounds
                ? /неделя/i.test(mode.bounds.contextLabel)
                  ? `Задача привязана к цели. Выберите день: ${mode.bounds.contextLabel}.`
                  : `Этап внутри «${mode.bounds.contextLabel}». Дедлайн: ${mode.bounds.min} — ${mode.bounds.max}.`
                : "Задача будет привязана к выбранной цели. Укажите дату дедлайна."}
            </p>
          )}

          {mode.kind === "milestone" && mode.allowWeekLink && !mode.goalId && (
            <div className="space-y-2">
              <Label>Неделя</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={weekLinkScope === "this" ? "secondary" : "outline"}
                  onClick={() => setWeekLinkScope("this")}
                >
                  Эта неделя
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={weekLinkScope === "next" ? "secondary" : "outline"}
                  onClick={() => setWeekLinkScope("next")}
                >
                  Следующая неделя
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Отдельная недельная цель без привязки к годовой и квартальной.
              </p>
            </div>
          )}

          {mode.kind === "weekly" && !isEdit && (
            <div className="space-y-2">
              <Label>Неделя</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={weeklyScope === "this" ? "secondary" : "outline"}
                  onClick={() => setWeeklyScope("this")}
                >
                  Эта неделя
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={weeklyScope === "next" ? "secondary" : "outline"}
                  onClick={() => setWeeklyScope("next")}
                >
                  Следующая неделя
                </Button>
              </div>
            </div>
          )}

          {(mode.kind === "milestone" ||
            mode.kind === "weekly" ||
            mode.kind === "monthly" ||
            mode.kind === "edit-milestone" ||
            (mode.kind === "edit-goal" &&
              (mode.goalType === "weekly" || mode.goalType === "monthly"))) &&
            !(mode.kind === "milestone" && mode.allowWeekLink && !mode.goalId) && (
            <div>
              <Label>
                {mode.kind === "weekly" ||
                (mode.kind === "edit-goal" && mode.goalType === "weekly")
                  ? "Дедлайн (конец недели)"
                  : mode.kind === "monthly" ||
                      (mode.kind === "edit-goal" && mode.goalType === "monthly")
                    ? "Дедлайн (конец месяца)"
                    : mode.kind === "milestone" && mode.bounds
                      ? "Дедлайн этапа"
                      : "Дедлайн"}
              </Label>
              {mode.kind === "milestone" && mode.bounds && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {mode.bounds.presets.map((p, i) => (
                    <Button
                      key={`${p.date}-${i}`}
                      type="button"
                      variant={dueDate === p.date ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setDueDate(p.date)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              )}
              {mode.kind === "milestone" &&
                !mode.goalId &&
                !mode.allowWeekLink && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDueDate(todayIso)}
                  >
                    Сегодня
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDueDate(weekEndIso)}
                  >
                    Конец недели
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDueDate(monthEndIso)}
                  >
                    Конец месяца
                  </Button>
                </div>
              )}
              <Input
                type="date"
                value={dueDate}
                min={
                  mode.kind === "milestone" ? mode.bounds?.min : undefined
                }
                max={
                  mode.kind === "milestone" ? mode.bounds?.max : undefined
                }
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1"
              />
              {mode.kind === "weekly" && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Появится в «Эта неделя» и на дашборде.
                </p>
              )}
            </div>
          )}

          {(mode.kind === "milestone" || mode.kind === "edit-milestone") && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isMajor}
                onChange={(e) => setIsMajor(e.target.checked)}
                className="rounded border-border"
              />
              <span>
                Крупная задача{" "}
                <span className="text-xs text-muted-foreground">
                  (больше баллов в индексе; годовые и квартальные цели крупные по умолчанию)
                </span>
              </span>
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={submitting || !title.trim()}>
            {isEdit ? "Сохранить" : "Создать"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
