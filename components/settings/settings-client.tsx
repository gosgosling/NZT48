"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, Save, Download, Upload, RotateCw } from "lucide-react";
import type { SettingsData } from "@/lib/queries/settings";
import { ACTION_DESCRIPTIONS, ACTION_LABELS, type ActionType } from "@/lib/kpi/rules";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/components/confirm-provider";
import { useRefresh } from "@/lib/hooks/use-refresh";
import { useServerProps } from "@/lib/hooks/use-server-props";

const PALETTE = [
  "199 89% 48%",
  "142 71% 45%",
  "45 93% 58%",
  "339 82% 60%",
  "262 83% 62%",
  "24 95% 53%",
  "173 80% 40%",
  "280 70% 55%",
  "0 72% 51%",
  "210 40% 60%",
];

const ICONS = [
  "heart-pulse",
  "briefcase",
  "wallet",
  "users",
  "graduation-cap",
  "palette",
  "home",
  "sparkles",
  "dumbbell",
  "book-open",
  "rocket",
  "leaf",
];

export function SettingsClient({ initial }: { initial: SettingsData }) {
  const { refresh } = useRefresh();
  const confirm = useConfirm();
  const [spheres, setSpheres] = useServerProps(initial.spheres);
  const [rules, setRules] = useServerProps(initial.rules);
  const [plannedMax, setPlannedMax] = useServerProps(initial.plannedMax);
  const [saving, setSaving] = useState(false);

  async function saveRules() {
    setSaving(true);
    const res = await fetch("/api/settings/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rules, plannedMax }),
    });
    setSaving(false);
    if (res.ok) refresh();
  }

  async function saveSpheres() {
    setSaving(true);
    const res = await fetch("/api/settings/spheres", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spheres }),
    });
    setSaving(false);
    if (res.ok) refresh();
  }

  function updateSphere(id: number, patch: Partial<(typeof spheres)[number]>) {
    setSpheres((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addSphere() {
    const tempId = -Date.now();
    setSpheres((prev) => [
      ...prev,
      {
        id: tempId,
        name: "Новая сфера",
        color: PALETTE[prev.length % PALETTE.length],
        icon: ICONS[prev.length % ICONS.length],
        order: prev.length + 1,
      },
    ]);
  }

  async function removeSphere(id: number) {
    const ok = await confirm({
      title: "Удалить сферу?",
      description:
        "Все её цели и микро-дедлайны тоже будут удалены при сохранении. Это действие необратимо.",
      destructive: true,
      confirmLabel: "Удалить",
    });
    if (!ok) return;
    setSpheres((prev) => prev.filter((s) => s.id !== id));
  }

  async function exportDb() {
    window.location.href = "/api/backup/export";
  }

  async function exportJson() {
    window.location.href = "/api/backup/export-json";
  }

  async function resetTodaySeed() {
    const ok = await confirm({
      title: "Создать демо-данные?",
      description: "Будут созданы примеры целей и записей за последние 2 недели.",
      confirmLabel: "Создать",
    });
    if (!ok) return;
    await fetch("/api/dev/seed-demo", { method: "POST" });
    refresh();
  }

  async function clearAllPlan() {
    const ok = await confirm({
      title: "Удалить весь план?",
      description:
        "Будут удалены все цели, дедлайны и привычки. История баллов не затрагивается.",
      destructive: true,
      confirmLabel: "Удалить всё",
    });
    if (!ok) return;
    await fetch("/api/settings/cleanup-plan", { method: "POST" });
    refresh();
  }

  async function clearScoreHistory() {
    const ok = await confirm({
      title: "Очистить историю баллов?",
      description:
        "Удалятся все записи журнала баллов и чекины. Цели, дедлайны и привычки останутся.",
      destructive: true,
      confirmLabel: "Очистить",
    });
    if (!ok) return;
    await fetch("/api/settings/clear-history", { method: "POST" });
    refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Сферы жизни</CardTitle>
            <CardDescription>
              8 сфер по умолчанию. Можно переименовать, сменить цвет и иконку, добавить свои.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addSphere}>
              <Plus className="h-4 w-4" /> Сфера
            </Button>
            <Button size="sm" onClick={saveSpheres} disabled={saving}>
              <Save className="h-4 w-4" /> Сохранить
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {spheres.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/40 p-3"
              >
                <span
                  className="h-10 w-10 shrink-0 rounded-md"
                  style={{ background: `hsl(${s.color})` }}
                />
                <Input
                  className="max-w-xs"
                  value={s.name}
                  onChange={(e) => updateSphere(s.id, { name: e.target.value })}
                />
                <div className="flex flex-wrap gap-1">
                  {PALETTE.map((c) => (
                    <button
                      key={c}
                      onClick={() => updateSphere(s.id, { color: c })}
                      className={cn(
                        "h-5 w-5 rounded-sm border-2 transition",
                        s.color === c ? "border-foreground" : "border-transparent",
                      )}
                      style={{ background: `hsl(${c})` }}
                    />
                  ))}
                </div>
                <Input
                  className="max-w-[140px]"
                  value={s.icon}
                  onChange={(e) => updateSphere(s.id, { icon: e.target.value })}
                  placeholder="lucide icon"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSphere(s.id)}
                  className="ml-auto text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Правила баллов</CardTitle>
            <CardDescription>
              Сколько очков начисляется за каждое действие. Базовые значения — как на скриншоте.
            </CardDescription>
          </div>
          <Button size="sm" onClick={saveRules} disabled={saving}>
            <Save className="h-4 w-4" /> Сохранить
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border border-border/40">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2">Действие</th>
                  <th className="w-24 px-4 py-2 text-center">Баллы</th>
                  <th className="px-4 py-2">Почему</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {(Object.keys(ACTION_LABELS) as ActionType[]).map((key) => (
                  <tr key={key} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{ACTION_LABELS[key]}</td>
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        className="h-8 w-20 text-center tabular-nums"
                        value={rules[key]}
                        onChange={(e) =>
                          setRules((r) => ({ ...r, [key]: parseInt(e.target.value || "0", 10) }))
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {ACTION_DESCRIPTIONS[key]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <h3 className="mb-3 text-sm font-medium">Плановые максимумы</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(["weekly", "monthly", "quarterly", "annual"] as const).map((k) => (
                <div key={k}>
                  <Label className="text-xs text-muted-foreground capitalize">
                    {k === "weekly"
                      ? "Неделя"
                      : k === "monthly"
                        ? "Месяц"
                        : k === "quarterly"
                          ? "Квартал"
                          : "Год"}
                  </Label>
                  <Input
                    type="number"
                    value={plannedMax[k]}
                    onChange={(e) =>
                      setPlannedMax((p) => ({
                        ...p,
                        [k]: parseInt(e.target.value || "0", 10),
                      }))
                    }
                    className="mt-1 tabular-nums"
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Используется в формуле: Индекс = Сумма баллов / Плановый максимум × 100
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Данные и бэкап</CardTitle>
          <CardDescription>
            Локальная БД SQLite. Можно скачать целиком и положить рядом резервную копию.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportDb}>
            <Download className="h-4 w-4" /> Скачать БД (.db)
          </Button>
          <Button variant="outline" onClick={exportJson}>
            <Download className="h-4 w-4" /> Экспорт в JSON
          </Button>
          <Button variant="outline" disabled>
            <Upload className="h-4 w-4" /> Импорт (скоро)
          </Button>
          <Button variant="outline" onClick={resetTodaySeed}>
            <RotateCw className="h-4 w-4" /> Создать демо-данные
          </Button>
          <Button variant="destructive" onClick={clearAllPlan}>
            <Trash2 className="h-4 w-4" /> Удалить все цели и привычки
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await fetch("/api/reports/prune-empty", { method: "POST" });
              refresh();
            }}
          >
            Удалить пустые отчёты
          </Button>
          <Button variant="outline" onClick={clearScoreHistory}>
            Очистить историю баллов
          </Button>
          <Badge variant="secondary" className="ml-auto">
            v0.1 · локальный режим
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
}
