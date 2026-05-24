"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft } from "lucide-react";
import type { GoalsPageData } from "@/lib/queries/goals";
import {
  getAttachPickerData,
  groupAnnualsBySphere,
  hasAnyParentOption,
  type AnnualAttachOption,
} from "@/lib/goals/goal-attach";
import type { MilestoneDateBounds } from "@/lib/goals/milestone-bounds";
import type { WeekScope } from "@/lib/goals/week-bounds";

export type PickParentGoalState = {
  /** Если не задано — показываются годовые цели всех сфер */
  sphereId?: number;
  presetDate?: string;
  isMajor?: boolean;
  /** При добавлении с вкладки недели — даты только внутри выбранной недели */
  weekBounds?: MilestoneDateBounds;
  weekScope?: WeekScope;
} | null;

export function PickParentGoalDialog({
  data,
  state,
  onClose,
  onPickGoal,
  onPickWeekOnly,
}: {
  data: GoalsPageData;
  state: PickParentGoalState;
  onClose: () => void;
  onPickGoal: (goalId: number) => void;
  onPickWeekOnly: () => void;
}) {
  const [selectedAnnual, setSelectedAnnual] = useState<AnnualAttachOption | null>(
    null,
  );

  const picker = state
    ? getAttachPickerData(data, state.sphereId)
    : { annuals: [], orphanQuarterlies: [] };
  const annualGroups = useMemo(
    () => groupAnnualsBySphere(picker.annuals),
    [picker.annuals],
  );

  if (!state) return null;

  const showAllSpheres = state.sphereId == null;
  const step = selectedAnnual ? "quarter" : "annual";

  function renderAnnualButton(a: AnnualAttachOption) {
    return (
      <Button
        key={a.annualId}
        variant="outline"
        className="h-auto w-full justify-start py-2 text-left"
        onClick={() => pickAnnual(a)}
      >
        {!showAllSpheres && (
          <span className="block text-xs text-muted-foreground">
            {a.sphereName}
            {a.quarterlies.length > 0 && ` · ${a.quarterlies.length} кв.`}
          </span>
        )}
        {showAllSpheres && a.quarterlies.length > 0 && (
          <span className="block text-xs text-muted-foreground">
            {a.quarterlies.length} квартальных
          </span>
        )}
        <span className="block text-sm font-medium">{a.annualTitle}</span>
      </Button>
    );
  }

  function handleClose() {
    setSelectedAnnual(null);
    onClose();
  }

  function pickAnnual(a: AnnualAttachOption) {
    if (a.quarterlies.length === 0) {
      onPickGoal(a.annualId);
      setSelectedAnnual(null);
      return;
    }
    setSelectedAnnual(a);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === "annual"
              ? "К какой цели привязать?"
              : "Квартал (необязательно)"}
          </DialogTitle>
          <DialogDescription>
            {step === "annual"
              ? "Сначала выберите годовую цель. Задачу на неделю можно добавить без квартала."
              : `Годовая: «${selectedAnnual?.annualTitle}». Можно привязать к ней или к квартальной цели.`}
          </DialogDescription>
        </DialogHeader>

        {step === "annual" && (
          <div className="space-y-4">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                handleClose();
                onPickWeekOnly();
              }}
            >
              <span className="text-sm font-medium">Только на неделю</span>
              <span className="ml-2 text-xs text-muted-foreground">
                без годовой и квартальной
              </span>
            </Button>

            {picker.annuals.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Годовые цели
                </p>
                <ul className="max-h-64 space-y-3 overflow-y-auto">
                  {showAllSpheres
                    ? annualGroups.map((g) => (
                        <li key={g.sphereName} className="space-y-1">
                          <p className="px-1 text-xs font-medium text-muted-foreground">
                            {g.sphereName}
                          </p>
                          <div className="space-y-1">
                            {g.items.map((a) => renderAnnualButton(a))}
                          </div>
                        </li>
                      ))
                    : picker.annuals.map((a) => (
                        <li key={a.annualId}>{renderAnnualButton(a)}</li>
                      ))}
                </ul>
              </div>
            )}

            {picker.orphanQuarterlies.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Квартальные без годовой
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto">
                  {picker.orphanQuarterlies.map((q) => (
                    <li key={q.id}>
                      <Button
                        variant="outline"
                        className="h-auto w-full justify-start gap-2 py-2 text-left"
                        onClick={() => onPickGoal(q.id)}
                      >
                        <Badge variant="secondary" className="text-[10px]">
                          Q{q.quarter}
                        </Badge>
                        <span className="text-sm">{q.title}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!hasAnyParentOption(picker) && picker.annuals.length === 0 && (
              <p className="text-center text-sm text-muted-foreground">
                Нет годовых целей. Создайте годовую или выберите «Только на неделю».
              </p>
            )}
          </div>
        )}

        {step === "quarter" && selectedAnnual && (
          <div className="space-y-2">
            <Button
              variant="default"
              className="w-full justify-start"
              onClick={() => {
                onPickGoal(selectedAnnual.annualId);
                setSelectedAnnual(null);
              }}
            >
              К годовой цели
              <span className="ml-2 truncate text-xs font-normal opacity-80">
                {selectedAnnual.annualTitle}
              </span>
            </Button>

            {selectedAnnual.quarterlies.map((q) => (
              <Button
                key={q.id}
                variant="outline"
                className="h-auto w-full justify-start gap-2 py-2"
                onClick={() => {
                  onPickGoal(q.id);
                  setSelectedAnnual(null);
                }}
              >
                <Badge variant="secondary" className="text-[10px]">
                  Q{q.quarter}
                </Badge>
                <span className="text-sm">{q.title}</span>
              </Button>
            ))}

            <Button
              variant="ghost"
              size="sm"
              className="mt-2 gap-1"
              onClick={() => setSelectedAnnual(null)}
            >
              <ChevronLeft className="h-4 w-4" />
              Назад к годовым
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
