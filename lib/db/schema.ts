import { sqliteTable, integer, text, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const spheres = sqliteTable("spheres", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  color: text("color").notNull(),
  icon: text("icon").notNull(),
  order: integer("order").notNull().default(0),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

export const goals = sqliteTable(
  "goals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sphereId: integer("sphere_id")
      .notNull()
      .references(() => spheres.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    type: text("type", {
      enum: ["annual", "quarterly", "monthly", "weekly"],
    }).notNull(),
    year: integer("year").notNull(),
    quarter: integer("quarter"),
    targetDate: text("target_date"),
    status: text("status", { enum: ["active", "done", "archived"] })
      .notNull()
      .default("active"),
    parentGoalId: integer("parent_goal_id"),
    weight: integer("weight").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => ({
    sphereIdx: index("goals_sphere_idx").on(t.sphereId),
    typeYearIdx: index("goals_type_year_idx").on(t.type, t.year),
  }),
);

export const milestones = sqliteTable(
  "milestones",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    goalId: integer("goal_id")
      .notNull()
      .references(() => goals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    dueDate: text("due_date").notNull(),
    status: text("status", { enum: ["pending", "in_progress", "done", "missed"] })
      .notNull()
      .default("pending"),
    isMajor: integer("is_major", { mode: "boolean" }).notNull().default(false),
    completedAt: text("completed_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => ({
    goalIdx: index("milestones_goal_idx").on(t.goalId),
    dueIdx: index("milestones_due_idx").on(t.dueDate),
    statusIdx: index("milestones_status_idx").on(t.status),
  }),
);

export const scoreEvents = sqliteTable(
  "score_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    occurredDate: text("occurred_date").notNull(),
    actionType: text("action_type", {
      enum: [
        "micro_done",
        "major_done",
        "overdue_done",
        "habit_done",
        "weekly_checkin",
        "streak_3_bonus",
        "missed_no_reason",
        "moved_with_reason",
      ],
    }).notNull(),
    points: integer("points").notNull(),
    sphereId: integer("sphere_id").references(() => spheres.id, { onDelete: "set null" }),
    goalId: integer("goal_id").references(() => goals.id, { onDelete: "set null" }),
    milestoneId: integer("milestone_id").references(() => milestones.id, {
      onDelete: "set null",
    }),
    comment: text("comment"),
  },
  (t) => ({
    dateIdx: index("score_events_date_idx").on(t.occurredDate),
    actionIdx: index("score_events_action_idx").on(t.actionType),
    sphereIdx: index("score_events_sphere_idx").on(t.sphereId),
  }),
);

export const checkins = sqliteTable(
  "checkins",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type", { enum: ["weekly", "monthly", "quarterly", "annual"] }).notNull(),
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end").notNull(),
    reflection: text("reflection"),
    mood: integer("mood"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => ({
    typePeriodIdx: index("checkins_type_period_idx").on(t.type, t.periodStart),
  }),
);

export const deadlineMoves = sqliteTable("deadline_moves", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  milestoneId: integer("milestone_id")
    .notNull()
    .references(() => milestones.id, { onDelete: "cascade" }),
  oldDue: text("old_due").notNull(),
  newDue: text("new_due").notNull(),
  reason: text("reason").notNull(),
  movedAt: text("moved_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

export const reports = sqliteTable(
  "reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type", { enum: ["weekly", "monthly", "quarterly", "annual"] }).notNull(),
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end").notNull(),
    generatedAt: text("generated_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    isAuto: integer("is_auto", { mode: "boolean" }).notNull().default(false),
    summaryJson: text("summary_json"),
    indexValue: real("index_value"),
  },
  (t) => ({
    typePeriodIdx: index("reports_type_period_idx").on(t.type, t.periodStart),
  }),
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

export const habits = sqliteTable(
  "habits",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sphereId: integer("sphere_id")
      .notNull()
      .references(() => spheres.id, { onDelete: "cascade" }),
    goalId: integer("goal_id").references(() => goals.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    dayOfWeek: integer("day_of_week").notNull(), // первый день (сортировка), 1=Пн … 7=Вс
    daysOfWeek: text("days_of_week").notNull().default("1"), // "1,3,5" ISO-дни
    time: text("time").notNull(), // HH:mm
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => ({
    sphereIdx: index("habits_sphere_idx").on(t.sphereId),
    goalIdx: index("habits_goal_idx").on(t.goalId),
    activeIdx: index("habits_active_idx").on(t.isActive),
  }),
);

export const habitCompletions = sqliteTable(
  "habit_completions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    habitId: integer("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    scheduledDate: text("scheduled_date").notNull(),
    completedAt: text("completed_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => ({
    habitDateIdx: index("habit_completions_habit_date_idx").on(
      t.habitId,
      t.scheduledDate,
    ),
  }),
);

export type Sphere = typeof spheres.$inferSelect;
export type NewSphere = typeof spheres.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;
export type Milestone = typeof milestones.$inferSelect;
export type NewMilestone = typeof milestones.$inferInsert;
export type ScoreEvent = typeof scoreEvents.$inferSelect;
export type NewScoreEvent = typeof scoreEvents.$inferInsert;
export type Checkin = typeof checkins.$inferSelect;
export type NewCheckin = typeof checkins.$inferInsert;
export type DeadlineMove = typeof deadlineMoves.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type Setting = typeof settings.$inferSelect;
export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitCompletion = typeof habitCompletions.$inferSelect;
