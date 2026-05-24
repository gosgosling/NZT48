import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, locale = "ru-RU"): string {
  const d =
    typeof date === "string"
      ? new Date(date.includes("T") ? date : `${date}T12:00:00`)
      : date;
  return d.toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Компактная дата для узких колонок — без переноса «г.» */
export function formatDateShort(date: Date | string): string {
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y, m, d] = date.split("-");
    return `${d}.${m}.${y}`;
  }
  const dt =
    typeof date === "string"
      ? new Date(date.includes("T") ? date : `${date}T12:00:00`)
      : date;
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${dt.getFullYear()}`;
}

export function formatDateTime(date: Date | string, locale = "ru-RU"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString(locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysBetween(a: Date | string, b: Date | string): number {
  const dateA = typeof a === "string" ? new Date(a) : a;
  const dateB = typeof b === "string" ? new Date(b) : b;
  const ms = dateB.getTime() - dateA.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function quarterFromMonth(monthIndex0: number): 1 | 2 | 3 | 4 {
  return (Math.floor(monthIndex0 / 3) + 1) as 1 | 2 | 3 | 4;
}

export function currentQuarter(): { year: number; quarter: 1 | 2 | 3 | 4 } {
  const now = new Date();
  return { year: now.getFullYear(), quarter: quarterFromMonth(now.getMonth()) };
}

export function zoneFromIndex(index: number): "green" | "yellow" | "red" {
  if (index >= 80) return "green";
  if (index >= 50) return "yellow";
  return "red";
}

export function zoneLabel(zone: "green" | "yellow" | "red"): string {
  switch (zone) {
    case "green":
      return "Рост";
    case "yellow":
      return "Стабилизация";
    case "red":
      return "Точка опоры";
  }
}

export function pluralRu(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}
