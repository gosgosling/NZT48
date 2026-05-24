import { PageHeader } from "@/components/layout/page-header";

import { DashboardClient } from "@/components/dashboard/dashboard-client";

import { WeeklyReviewModal } from "@/components/dashboard/weekly-review-modal";

import { getDashboardData } from "@/lib/queries/dashboard";

import { getWeeklyReviewStatus } from "@/lib/weekly-review/status";

import { runReportsOnAppLaunch } from "@/lib/reports/on-app-launch";

import { getDashboardAlerts } from "@/lib/notifications/alerts";

import { DashboardAlerts } from "@/components/dashboard/dashboard-alerts";



export const dynamic = "force-dynamic";



export default async function DashboardPage({

  searchParams,

}: {

  searchParams: Promise<{ w?: string }>;

}) {

  const sp = await searchParams;

  const raw = parseInt(sp.w ?? "0", 10);

  const weekOffset = Number.isFinite(raw) ? Math.min(0, raw) : 0;



  const generatedReports =

    weekOffset === 0 ? await runReportsOnAppLaunch() : [];

  const data = await getDashboardData(weekOffset);

  const review = await getWeeklyReviewStatus();

  const alerts =

    weekOffset === 0 ? await getDashboardAlerts(generatedReports) : [];



  return (

    <div>

      <PageHeader

        title="Дашборд"

        description="Личный «Индекс роста» — прибыль минус штрафы за простой"

      />

      {weekOffset === 0 && <DashboardAlerts alerts={alerts} />}

      <WeeklyReviewModal initial={review} />

      <DashboardClient data={data} />

    </div>

  );

}

