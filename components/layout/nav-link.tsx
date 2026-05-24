"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition, type ComponentType } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  hotkey: string;
}

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  return (
    <>
      {pendingHref && (
        <div
          className="pointer-events-none fixed left-64 right-0 top-0 z-50 h-0.5 animate-pulse bg-primary"
          aria-hidden
        />
      )}
      {items.map(({ href, label, icon: Icon, hotkey }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        const pending = pendingHref === href;

        return (
          <Link
            key={href}
            href={href}
            prefetch
            onClick={() => {
              if (active) return;
              setPendingHref(href);
              startTransition(() => {});
            }}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-primary/15 text-primary font-medium"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
              pending && "opacity-70",
            )}
          >
            {pending ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" />
            ) : (
              <Icon className="h-[18px] w-[18px]" />
            )}
            <span className="flex-1">{label}</span>
            <kbd
              className={cn(
                "hidden rounded border border-border bg-background/50 px-1.5 py-0.5 text-[10px] uppercase tracking-wider opacity-0 transition-opacity group-hover:opacity-100 lg:inline-block",
              )}
            >
              {hotkey}
            </kbd>
          </Link>
        );
      })}
    </>
  );
}
