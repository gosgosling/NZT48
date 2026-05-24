import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { Hotkeys } from "@/components/layout/hotkeys";
import { Providers } from "@/components/providers";
import { ensureDbInitialized } from "@/lib/db/init";

export const metadata: Metadata = {
  title: "NZT48 · Цех роста",
  description: "Личный воркспейс целей с Индексом роста и PDF-отчётами",
};

ensureDbInitialized();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        <Providers>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 overflow-auto scrollbar-thin">
              <div className="mx-auto max-w-7xl p-8 animate-fade-in">{children}</div>
            </main>
          </div>
          <Hotkeys />
        </Providers>
      </body>
    </html>
  );
}
