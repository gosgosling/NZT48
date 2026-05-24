import { PageHeader } from "@/components/layout/page-header";
import { ReportsClient } from "@/components/reports/reports-client";
import { getReportsData } from "@/lib/queries/reports";
import { runReportsOnAppLaunch } from "@/lib/reports/on-app-launch";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  await runReportsOnAppLaunch();
  const data = await getReportsData();
  return (
    <div>
      <PageHeader
        title="Отчёты"
        description="PDF-отчёты за неделю, месяц, квартал и год. Генерируются автоматически или по кнопке"
      />
      <ReportsClient initial={data} />
    </div>
  );
}
