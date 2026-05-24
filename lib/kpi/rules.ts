export type ActionType =
  | "micro_done"
  | "major_done"
  | "overdue_done"
  | "habit_done"
  | "weekly_checkin"
  | "streak_3_bonus"
  | "missed_no_reason"
  | "moved_with_reason";

export interface ScoreRules {
  micro_done: number;
  major_done: number;
  overdue_done: number;
  habit_done: number;
  weekly_checkin: number;
  streak_3_bonus: number;
  missed_no_reason: number;
  moved_with_reason: number;
}

export const DEFAULT_RULES: ScoreRules = {
  micro_done: 5,
  major_done: 15,
  overdue_done: 2,
  habit_done: 5,
  weekly_checkin: 10,
  streak_3_bonus: 20,
  missed_no_reason: -10,
  moved_with_reason: 0,
};

export const ACTION_LABELS: Record<ActionType, string> = {
  micro_done: "Микро-дедлайн выполнен в срок",
  major_done: "Крупный этап завершён в срок",
  overdue_done: "Просроченный дедлайн закрыт",
  habit_done: "Привычка выполнена",
  weekly_checkin: "Еженедельный чекин",
  streak_3_bonus: "Цепочка не прервана",
  missed_no_reason: "Пропущен дедлайн без переноса",
  moved_with_reason: "Перенос дедлайна с комментарием",
};

export const ACTION_DESCRIPTIONS: Record<ActionType, string> = {
  micro_done: "Поощряем старт, а не перфекционизм",
  major_done: "Вознаграждаем результат",
  overdue_done: "Не штрафуем за задержку, а поощряем закрытие",
  habit_done: "Регулярные действия по расписанию",
  weekly_checkin: "Поддерживаем осознанность",
  streak_3_bonus: "Геймификация привычки (3 дня подряд)",
  missed_no_reason: "Не наказываем, но даём обратную связь",
  moved_with_reason: "Учим анализировать, а не винить",
};
