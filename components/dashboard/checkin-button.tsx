"use client";

import { useEffect, useState } from "react";
import { useRefresh } from "@/lib/hooks/use-refresh";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  periodStart: string;
  periodEnd: string;
  label: string;
}

const MOODS = [
  { value: 1, emoji: "😞", label: "Тяжело" },
  { value: 2, emoji: "😐", label: "Так себе" },
  { value: 3, emoji: "🙂", label: "Норм" },
  { value: 4, emoji: "😊", label: "Хорошо" },
  { value: 5, emoji: "🔥", label: "Огонь" },
];

export function CheckinButton({ periodStart, periodEnd, label }: Props) {
  const { refresh } = useRefresh();
  const [open, setOpen] = useState(false);
  const [reflection, setReflection] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const open = () => setOpen(true);
    window.addEventListener("nzt48:open-checkin", open);
    return () => window.removeEventListener("nzt48:open-checkin", open);
  }, []);

  async function submit() {
    setSubmitting(true);
    await fetch("/api/checkins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "weekly",
        periodStart,
        periodEnd,
        reflection: reflection.trim() || null,
        mood,
      }),
    });
    setSubmitting(false);
    setOpen(false);
    setReflection("");
    setMood(null);
    refresh();
  }

  return (
    <>
      <Button id="checkin" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <ClipboardCheck className="h-4 w-4" />
        Еженедельный чекин
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Чекин · {label}</DialogTitle>
            <DialogDescription>
              За еженедельную рефлексию начисляется +10 баллов. Это поддерживает осознанность,
              а не перфекционизм.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Как ощущалась неделя?</Label>
              <div className="mt-2 flex gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => setMood(m.value)}
                    className={cn(
                      "flex flex-1 flex-col items-center gap-1 rounded-lg border-2 p-3 text-xs transition",
                      mood === m.value
                        ? "border-primary bg-primary/10"
                        : "border-border/40 hover:border-border",
                    )}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Что важного сделано? Что мешало? Чего хочу на следующей неделе?</Label>
              <Textarea
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                rows={6}
                className="mt-1"
                placeholder="Свободный текст. Несколько фраз достаточно."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button onClick={submit} disabled={submitting}>
              Сохранить чекин (+10)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
