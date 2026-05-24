import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { goals, milestones, scoreEvents, spheres } from "@/lib/db/schema";
import { addDays, format, subDays } from "date-fns";
import { eq } from "drizzle-orm";
import { revalidateArea } from "@/lib/revalidate";

export async function POST() {
  const today = new Date();
  const todayIso = format(today, "yyyy-MM-dd");
  const year = today.getFullYear();
  const quarter = Math.floor(today.getMonth() / 3) + 1;

  const allSpheres = db.select().from(spheres).all();
  if (allSpheres.length === 0) {
    return NextResponse.json({ error: "no_spheres" }, { status: 400 });
  }

  const demoGoals = [
    {
      sphereName: "Здоровье",
      annual: "Стать здоровее физически",
      quarterly: "Бегать 3 раза в неделю",
      ms: [
        { title: "Пробежка 5 км", days: -2 },
        { title: "Пробежка 7 км", days: 2 },
        { title: "Полумарафон", days: 30, isMajor: true },
      ],
    },
    {
      sphereName: "Карьера",
      annual: "Запустить новый продукт",
      quarterly: "MVP к концу квартала",
      ms: [
        { title: "Прототип UI", days: -5 },
        { title: "API готов", days: 5 },
        { title: "Релиз бета", days: 20, isMajor: true },
      ],
    },
    {
      sphereName: "Финансы",
      annual: "Накопить подушку 6 мес расходов",
      quarterly: "Откладывать 20% дохода",
      ms: [
        { title: "Бюджет месяца", days: -7 },
        { title: "Закрыть подписку", days: 1 },
        { title: "Перевод в накопления", days: 7 },
      ],
    },
    {
      sphereName: "Развитие",
      annual: "Прочитать 24 книги",
      quarterly: "6 книг за квартал",
      ms: [
        { title: "Закончить главу 5", days: -3 },
        { title: "Конспект книги", days: 4 },
      ],
    },
    {
      sphereName: "Отношения",
      annual: "Качественное время с близкими",
      quarterly: "1 выходной в неделю — семейный",
      ms: [
        { title: "Совместный ужин", days: 0 },
        { title: "Прогулка с родителями", days: 6 },
      ],
    },
  ];

  for (const g of demoGoals) {
    const sphere = allSpheres.find((s) => s.name === g.sphereName);
    if (!sphere) continue;

    const annual = db
      .insert(goals)
      .values({
        sphereId: sphere.id,
        title: g.annual,
        type: "annual",
        year,
      })
      .returning()
      .all()[0];

    const quarterly = db
      .insert(goals)
      .values({
        sphereId: sphere.id,
        title: g.quarterly,
        type: "quarterly",
        year,
        quarter,
        parentGoalId: annual.id,
      })
      .returning()
      .all()[0];

    for (const m of g.ms) {
      const ms = db
        .insert(milestones)
        .values({
          goalId: quarterly.id,
          title: m.title,
          dueDate: format(addDays(today, m.days), "yyyy-MM-dd"),
          isMajor: m.isMajor ?? false,
          status: m.days < -1 ? "done" : "pending",
          completedAt: m.days < -1 ? format(addDays(today, m.days), "yyyy-MM-dd") : null,
        })
        .returning()
        .all()[0];

      if (m.days < -1) {
        db.insert(scoreEvents)
          .values({
            occurredDate: format(addDays(today, m.days), "yyyy-MM-dd"),
            actionType: m.isMajor ? "major_done" : "micro_done",
            points: m.isMajor ? 15 : 5,
            sphereId: sphere.id,
            goalId: quarterly.id,
            milestoneId: ms.id,
            comment: m.title,
          })
          .run();
      }
    }
  }

  for (let i = 14; i >= 1; i--) {
    if (i % 3 === 0) continue;
    const sphere = allSpheres[i % allSpheres.length];
    db.insert(scoreEvents)
      .values({
        occurredDate: format(subDays(today, i), "yyyy-MM-dd"),
        actionType: i % 5 === 0 ? "major_done" : "micro_done",
        points: i % 5 === 0 ? 15 : 5,
        sphereId: sphere.id,
        comment: "Демо-активность",
      })
      .run();
  }

  revalidateArea("all");
  return NextResponse.json({ ok: true });
}
