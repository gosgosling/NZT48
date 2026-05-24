import "server-only";
import { rawDb, db } from "./client";
import { spheres, settings } from "./schema";
import { sql } from "drizzle-orm";
import { DEFAULT_RULES } from "../kpi/rules";
import { DEFAULT_PLANNED_MAX } from "../kpi/score";
import { cleanupOrphanGoals } from "../goals/delete-tree";
import { syncAllPeriodDeadlines } from "../goals/sync-period-milestone";
import { ensureAppStartedAt } from "../settings/app-meta";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS spheres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sphere_id INTEGER NOT NULL REFERENCES spheres(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  year INTEGER NOT NULL,
  quarter INTEGER,
  target_date TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  parent_goal_id INTEGER,
  weight INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS goals_sphere_idx ON goals(sphere_id);
CREATE INDEX IF NOT EXISTS goals_type_year_idx ON goals(type, year);

CREATE TABLE IF NOT EXISTS milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  is_major INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS milestones_goal_idx ON milestones(goal_id);
CREATE INDEX IF NOT EXISTS milestones_due_idx ON milestones(due_date);
CREATE INDEX IF NOT EXISTS milestones_status_idx ON milestones(status);

CREATE TABLE IF NOT EXISTS score_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  occurred_date TEXT NOT NULL,
  action_type TEXT NOT NULL,
  points INTEGER NOT NULL,
  sphere_id INTEGER REFERENCES spheres(id) ON DELETE SET NULL,
  goal_id INTEGER REFERENCES goals(id) ON DELETE SET NULL,
  milestone_id INTEGER REFERENCES milestones(id) ON DELETE SET NULL,
  comment TEXT
);
CREATE INDEX IF NOT EXISTS score_events_date_idx ON score_events(occurred_date);
CREATE INDEX IF NOT EXISTS score_events_action_idx ON score_events(action_type);
CREATE INDEX IF NOT EXISTS score_events_sphere_idx ON score_events(sphere_id);

CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  reflection TEXT,
  mood INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS checkins_type_period_idx ON checkins(type, period_start);

CREATE TABLE IF NOT EXISTS deadline_moves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  milestone_id INTEGER NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  old_due TEXT NOT NULL,
  new_due TEXT NOT NULL,
  reason TEXT NOT NULL,
  moved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  generated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_auto INTEGER NOT NULL DEFAULT 0,
  summary_json TEXT,
  index_value REAL
);
CREATE INDEX IF NOT EXISTS reports_type_period_idx ON reports(type, period_start);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sphere_id INTEGER NOT NULL REFERENCES spheres(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  day_of_week INTEGER NOT NULL,
  days_of_week TEXT NOT NULL DEFAULT '1',
  goal_id INTEGER REFERENCES goals(id) ON DELETE SET NULL,
  time TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS habits_sphere_idx ON habits(sphere_id);
CREATE INDEX IF NOT EXISTS habits_active_idx ON habits(is_active);

CREATE TABLE IF NOT EXISTS habit_completions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  scheduled_date TEXT NOT NULL,
  completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS habit_completions_habit_date_idx ON habit_completions(habit_id, scheduled_date);
`;

const DEFAULT_SPHERES = [
  { name: "Здоровье", color: "199 89% 48%", icon: "heart-pulse", order: 1 },
  { name: "Карьера", color: "142 71% 45%", icon: "briefcase", order: 2 },
  { name: "Финансы", color: "45 93% 58%", icon: "wallet", order: 3 },
  { name: "Отношения", color: "339 82% 60%", icon: "users", order: 4 },
  { name: "Развитие", color: "262 83% 62%", icon: "graduation-cap", order: 5 },
  { name: "Хобби и творчество", color: "24 95% 53%", icon: "palette", order: 6 },
  { name: "Быт и среда", color: "173 80% 40%", icon: "home", order: 7 },
  { name: "Духовное и смыслы", color: "280 70% 55%", icon: "sparkles", order: 8 },
];

let initialized = false;

function migrateHabitsGoalId(): void {
  const cols = rawDb.prepare("PRAGMA table_info(habits)").all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "goal_id")) {
    rawDb.exec("ALTER TABLE habits ADD COLUMN goal_id INTEGER REFERENCES goals(id) ON DELETE SET NULL");
    rawDb.exec("CREATE INDEX IF NOT EXISTS habits_goal_idx ON habits(goal_id)");
  }
}

/** Очки за «выполнено», оставшиеся после отмены этапа (баг до 2026-05). */
function migrateOrphanWeeklyCheckinScores(): void {
  const events = rawDb
    .prepare(
      "SELECT id, comment FROM score_events WHERE action_type = 'weekly_checkin'",
    )
    .all() as Array<{ id: number; comment: string | null }>;

  const hasCompleteCheckin = rawDb.prepare(
    `SELECT 1 FROM checkins
     WHERE type = 'weekly' AND period_start = ?
       AND (
         (reflection IS NOT NULL AND TRIM(reflection) != '')
         OR mood IS NOT NULL
       )
     LIMIT 1`,
  );

  for (const e of events) {
    const m = e.comment?.match(/^Чекин (\d{4}-\d{2}-\d{2}) —/);
    if (!m || !hasCompleteCheckin.get(m[1])) {
      rawDb.prepare("DELETE FROM score_events WHERE id = ?").run(e.id);
    }
  }
}

function migrateRevokedMilestoneScores(): void {
  rawDb.exec(`
    DELETE FROM score_events
    WHERE milestone_id IS NOT NULL
      AND action_type IN ('micro_done', 'major_done', 'overdue_done')
      AND milestone_id IN (
        SELECT id FROM milestones WHERE status != 'done'
      )
  `);
}

function migrateHabitsDaysOfWeek(): void {
  const cols = rawDb.prepare("PRAGMA table_info(habits)").all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "days_of_week")) {
    rawDb.exec(
      "ALTER TABLE habits ADD COLUMN days_of_week TEXT NOT NULL DEFAULT '1'",
    );
    rawDb.exec("UPDATE habits SET days_of_week = CAST(day_of_week AS TEXT)");
  }
}

export function ensureDbInitialized(): void {
  if (initialized) return;

  rawDb.exec(SCHEMA_SQL);

  const sphereCount = db
    .select({ c: sql<number>`count(*)` })
    .from(spheres)
    .all()[0]?.c ?? 0;

  if (sphereCount === 0) {
    db.insert(spheres).values(DEFAULT_SPHERES).run();
  }

  const settingsCount = db
    .select({ c: sql<number>`count(*)` })
    .from(settings)
    .all()[0]?.c ?? 0;

  if (settingsCount === 0) {
    db.insert(settings)
      .values([
        { key: "rules", value: JSON.stringify(DEFAULT_RULES) },
        { key: "planned_max", value: JSON.stringify(DEFAULT_PLANNED_MAX) },
      ])
      .run();
  }

  migrateHabitsDaysOfWeek();
  migrateHabitsGoalId();
  migrateOrphanWeeklyCheckinScores();
  migrateRevokedMilestoneScores();
  cleanupOrphanGoals();
  syncAllPeriodDeadlines();
  ensureAppStartedAt();

  initialized = true;
}
