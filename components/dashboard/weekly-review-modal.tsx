"use client";



import { useEffect, useState } from "react";

import Link from "next/link";

import {

  Dialog,

  DialogContent,

  DialogHeader,

  DialogTitle,

  DialogDescription,

  DialogFooter,

} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import { Textarea } from "@/components/ui/textarea";

import { Label } from "@/components/ui/label";

import { CalendarCheck, ListTodo } from "lucide-react";

import type { WeeklyReviewStatus } from "@/lib/weekly-review/status";

import { useRefresh } from "@/lib/hooks/use-refresh";

import { cn } from "@/lib/utils";



const MOODS = [

  { value: 1, emoji: "😞", label: "Тяжело" },

  { value: 2, emoji: "😐", label: "Так себе" },

  { value: 3, emoji: "🙂", label: "Норм" },

  { value: 4, emoji: "😊", label: "Хорошо" },

  { value: 5, emoji: "🔥", label: "Огонь" },

];



function isCheckinFilled(reflection: string, mood: number | null): boolean {

  return reflection.trim().length > 0 || mood != null;

}



export function WeeklyReviewModal({ initial }: { initial: WeeklyReviewStatus }) {

  const { refresh } = useRefresh();

  const [status, setStatus] = useState(initial);

  const [open, setOpen] = useState(initial.isRequired);

  const [reflection, setReflection] = useState("");

  const [mood, setMood] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);



  useEffect(() => {

    setStatus(initial);

    if (initial.isRequired) setOpen(true);

  }, [initial]);



  useEffect(() => {

    const openModal = () => setOpen(true);

    window.addEventListener("nzt48:open-weekly-review", openModal);

    return () => window.removeEventListener("nzt48:open-weekly-review", openModal);

  }, []);



  if (!status.inCheckinWindow && !open) return null;



  async function reloadStatus() {

    const res = await fetch("/api/weekly-review/status");

    if (res.ok) {

      const next = (await res.json()) as WeeklyReviewStatus;

      setStatus(next);

      if (!next.isRequired) setOpen(false);

    }

  }



  async function submitCheckin() {

    if (!isCheckinFilled(reflection, mood)) return;

    setSubmitting(true);

    await fetch("/api/checkins", {

      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({

        type: "weekly",

        periodStart: status.currentWeek.start,

        periodEnd: status.currentWeek.end,

        reflection: reflection.trim() || null,

        mood,

      }),

    });

    setSubmitting(false);

    setReflection("");

    setMood(null);

    await reloadStatus();

    refresh();

  }



  async function remindLater() {

    await fetch("/api/weekly-review/skip", {

      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ periodStart: status.currentWeek.start }),

    });

    setOpen(false);

    await reloadStatus();

    refresh();

  }



  const done = !status.needsCheckin && !status.needsNextWeekPlan;

  const canSubmitCheckin = isCheckinFilled(reflection, mood);



  return (

    <Dialog open={open} onOpenChange={setOpen}>

      <DialogContent className="max-w-lg">

        <DialogHeader>

          <DialogTitle>Воскресный чекин</DialogTitle>

          <DialogDescription>

            {status.currentWeek.label} ({status.currentWeek.start} —{" "}

            {status.currentWeek.end}). Доступно с 18:00 до 23:59. После чекина

            сформируется PDF-отчёт. Если не успеете — отчёт появится при следующем

            запуске приложения.

          </DialogDescription>

        </DialogHeader>



        <div className="space-y-5">

          {status.needsCheckin && (

            <section className="space-y-3 rounded-lg border border-border p-4">

              <div className="flex items-center gap-2 text-sm font-medium">

                <CalendarCheck className="h-4 w-4 text-primary" />

                Чекин за неделю

              </div>

              <div className="flex gap-2">

                {MOODS.map((m) => (

                  <button

                    key={m.value}

                    type="button"

                    onClick={() => setMood(m.value)}

                    className={cn(

                      "flex flex-1 flex-col items-center gap-1 rounded-lg border-2 p-2 text-[10px]",

                      mood === m.value ? "border-primary bg-primary/10" : "border-border/40",

                    )}

                  >

                    <span className="text-xl">{m.emoji}</span>

                    {m.label}

                  </button>

                ))}

              </div>

              <div>

                <Label>Рефлексия (попадёт в отчёт)</Label>

                <Textarea

                  className="mt-1"

                  rows={4}

                  value={reflection}

                  onChange={(e) => setReflection(e.target.value)}

                  placeholder="Что сделано, что мешало, фокус на следующую неделю"

                />

              </div>

              <Button

                onClick={submitCheckin}

                disabled={submitting || !canSubmitCheckin}

                className="w-full"

              >

                Сохранить чекин и сформировать отчёт (+10)

              </Button>

              {!canSubmitCheckin && (

                <p className="text-center text-xs text-muted-foreground">

                  Выберите настроение или напишите несколько слов в рефлексии.

                </p>

              )}

            </section>

          )}



          {status.needsNextWeekPlan && (

            <section className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-4">

              <div className="flex items-center gap-2 text-sm font-medium">

                <ListTodo className="h-4 w-4 text-primary" />

                Задачи на следующую неделю

              </div>

              <p className="text-xs text-muted-foreground">

                На следующую неделю нет задач с дедлайном. Добавьте «На неделю» или задачу

                с датой в нужном диапазоне.

              </p>

              <Button asChild variant="outline" className="w-full">

                <Link href="/goals">Открыть «Мои цели»</Link>

              </Button>

            </section>

          )}



          {done && (

            <p className="text-center text-sm text-zone-green">

              Чекин сохранён. Отчёт доступен в разделе «Отчёты».

            </p>

          )}

        </div>



        <DialogFooter className="flex-col gap-2 sm:flex-col">

          {done && <Button onClick={() => setOpen(false)}>Закрыть</Button>}

          {!done && status.needsCheckin && (

            <Button variant="ghost" size="sm" onClick={remindLater}>

              Позже (напомнить через час)

            </Button>

          )}

        </DialogFooter>

      </DialogContent>

    </Dialog>

  );

}

