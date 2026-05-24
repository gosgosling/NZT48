"use client";

import {
  LayoutDashboard,
  Target,
  BarChart3,
  CalendarDays,
  FileText,
  Settings,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { NavLinks } from "./nav-link";

const NAV = [
  { href: "/", label: "Дашборд", icon: LayoutDashboard, hotkey: "g d" },
  { href: "/goals", label: "Мои цели", icon: Target, hotkey: "g g" },
  { href: "/metrics", label: "Прогресс и метрики", icon: BarChart3, hotkey: "g m" },
  { href: "/calendar", label: "Календарь дедлайнов", icon: CalendarDays, hotkey: "g c" },
  { href: "/reports", label: "Отчёты (PDF)", icon: FileText, hotkey: "g r" },
  { href: "/settings", label: "Настройки", icon: Settings, hotkey: "g s" },
];

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-card/60">
      <div className="flex items-center gap-3 border-b border-border px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="flex flex-1 flex-col">
          <span className="text-sm font-semibold leading-tight">NZT48</span>
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Цех роста
          </span>
        </div>
        <ThemeToggle />
      </div>

      <nav className="flex-1 space-y-1 p-3">
        <NavLinks items={NAV} />
      </nav>

      <div className="border-t border-border p-4 text-xs text-muted-foreground">
        <div className="flex items-center justify-between">
          <span>Локальный режим</span>
          <span className="h-2 w-2 rounded-full bg-primary" />
        </div>
        <p className="mt-1 text-[11px] leading-snug">Данные хранятся на вашем ПК</p>
      </div>
    </aside>
  );
}
