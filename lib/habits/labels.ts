const DAY_LABELS = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function dayOfWeekLabel(dow: number): string {
  return DAY_LABELS[dow] ?? `День ${dow}`;
}
