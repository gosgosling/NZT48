import "server-only";
import { db } from "../db/client";
import { goals, milestones, spheres } from "../db/schema";
import { asc, eq } from "drizzle-orm";

export interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  status: "pending" | "in_progress" | "done" | "missed";
  isMajor: boolean;
  goalId: number;
  goalTitle: string;
  sphereId: number;
  sphereName: string;
  sphereColor: string;
}

export interface CalendarData {
  events: CalendarEvent[];
}

export async function getCalendarData(): Promise<CalendarData> {
  const rows = db
    .select({
      id: milestones.id,
      title: milestones.title,
      date: milestones.dueDate,
      status: milestones.status,
      isMajor: milestones.isMajor,
      goalId: milestones.goalId,
      goalTitle: goals.title,
      sphereId: goals.sphereId,
      sphereName: spheres.name,
      sphereColor: spheres.color,
    })
    .from(milestones)
    .innerJoin(goals, eq(milestones.goalId, goals.id))
    .innerJoin(spheres, eq(goals.sphereId, spheres.id))
    .orderBy(asc(milestones.dueDate))
    .all();

  return { events: rows };
}
