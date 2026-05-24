"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GoalEditChild } from "@/lib/goals/goal-edit-children";
import { cn } from "@/lib/utils";

export function GoalEditChildrenPanel({
  children,
  onChange,
  parentType,
}: {
  children: GoalEditChild[];
  onChange: (next: GoalEditChild[]) => void;
  parentType: "annual" | "quarterly";
}) {
  if (children.length === 0) return null;

  const quarterlies = children.filter((c) => c.kind === "quarterly");
  const milestones = children.filter((c) => c.kind === "milestone");

  function patch(id: number, kind: GoalEditChild["kind"], patch: Partial<GoalEditChild>) {
    onChange(
      children.map((c) =>
        c.id === id && c.kind === kind ? ({ ...c, ...patch } as GoalEditChild) : c,
      ),
    );
  }

  return (
    <div className="space-y-4 border-t border-border pt-3">
      <p className="text-xs font-medium text-muted-foreground">
        {parentType === "annual"
          ? "Привязанные квартальные цели и прямые этапы"
          : "Подзадачи внутри квартала"}
      </p>

      {parentType === "annual" && quarterlies.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs">Квартальные цели</Label>
          <ul className="space-y-2">
            {quarterlies.map((q) => (
              <li
                key={`q-${q.id}`}
                className="rounded-md border border-border/60 bg-muted/20 p-2 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">
                    Q{q.quarter}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    крупная
                  </Badge>
                </div>
                <Input
                  value={q.title}
                  onChange={(e) =>
                    patch(q.id, "quarterly", { title: e.target.value })
                  }
                  placeholder="Название"
                />
                <Select
                  value={String(q.quarter)}
                  onValueChange={(v) =>
                    patch(q.id, "quarterly", { quarter: parseInt(v, 10) })
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Q1</SelectItem>
                    <SelectItem value="2">Q2</SelectItem>
                    <SelectItem value="3">Q3</SelectItem>
                    <SelectItem value="4">Q4</SelectItem>
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
        </div>
      )}

      {milestones.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs">
            {parentType === "annual" ? "Прямые этапы года" : "Этапы квартала"}
          </Label>
          <ul className="space-y-2">
            {milestones.map((m) => (
              <li
                key={`m-${m.id}`}
                className="rounded-md border border-border/60 bg-muted/20 p-2 space-y-2"
              >
                <Input
                  value={m.title}
                  onChange={(e) =>
                    patch(m.id, "milestone", { title: e.target.value })
                  }
                  placeholder="Название"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="date"
                    value={m.dueDate}
                    onChange={(e) =>
                      patch(m.id, "milestone", { dueDate: e.target.value })
                    }
                    className="flex-1 min-w-[140px]"
                  />
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={m.isMajor}
                      onChange={(e) =>
                        patch(m.id, "milestone", { isMajor: e.target.checked })
                      }
                      className="rounded border-border"
                    />
                    Крупная
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={cn("text-[11px] text-muted-foreground")}>
        Привязка к родителю не меняется — только названия, квартал и даты.
      </p>
    </div>
  );
}
