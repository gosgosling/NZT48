"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Circle,
  Plus,
  AlertCircle,
  Trash2,
} from "lucide-react";
import type { TaskItem } from "@/lib/goals/tasks";
import { cn, formatDateShort } from "@/lib/utils";

interface Props {
  title: string;
  subtitle: string;
  tasks: TaskItem[];
  today: string;
  emptyHint: string;
  onToggle: (id: number, status: string) => void;
  onDelete: (id: number) => void;
  onAddTask: () => void;
}

export function TasksView({
  title,
  subtitle,
  tasks,
  today,
  emptyHint,
  onToggle,
  onDelete,
  onAddTask,
}: Props) {
  const pending = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Отмечайте выполнение кружком слева — это задачи (дедлайны), не годовые цели.
          </p>
        </div>
        <Button size="sm" onClick={onAddTask}>
          <Plus className="h-4 w-4" /> Добавить задачу
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TaskColumn
          title="К выполнению"
          tasks={pending}
          today={today}
          done={false}
          empty={emptyHint}
          onToggle={onToggle}
          onDelete={onDelete}
        />
        <TaskColumn
          title="Сделано"
          tasks={done}
          today={today}
          done
          empty="Пока ничего не отмечено выполненным"
          onToggle={onToggle}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}

function TaskColumn({
  title,
  tasks,
  today,
  done,
  empty,
  onToggle,
  onDelete,
}: {
  title: string;
  tasks: TaskItem[];
  today: string;
  done: boolean;
  empty: string;
  onToggle: (id: number, status: string) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-sm">
          {title}
          <Badge variant="secondary">{tasks.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {tasks.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y divide-border">
            {tasks.map((t) => {
              const overdue = !done && t.dueDate < today;
              return (
                <li
                  key={t.id}
                  className={cn(
                    "group flex items-center gap-2 px-4 py-3",
                    overdue && "bg-zone-red-soft/30",
                  )}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 shrink-0 gap-1.5 px-2"
                    onClick={() => onToggle(t.id, t.status)}
                    title={done ? "Вернуть в работу" : "Отметить выполненным"}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-zone-green" />
                    ) : overdue ? (
                      <AlertCircle className="h-4 w-4 text-zone-red" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                    {!done && (
                      <span className="text-[11px] text-muted-foreground">Готово</span>
                    )}
                  </Button>
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ background: `hsl(${t.sphereColor})` }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium", done && "line-through text-muted-foreground")}>
                      {t.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t.sphereName} · {t.goalTitle}
                    </p>
                  </div>
                  {t.isMajor && (
                    <Badge variant="outline" className="text-[10px]">
                      крупная
                    </Badge>
                  )}
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      overdue ? "font-medium text-zone-red" : "text-muted-foreground",
                    )}
                  >
                    {formatDateShort(t.dueDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(t.id)}
                    className="text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
