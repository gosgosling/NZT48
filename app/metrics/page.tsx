import { PageHeader } from "@/components/layout/page-header";
import { MetricsClient } from "@/components/metrics/metrics-client";
import { getMetricsData } from "@/lib/queries/metrics";

export const dynamic = "force-dynamic";

export default async function MetricsPage() {
  const data = await getMetricsData();
  return (
    <div>
      <PageHeader
        title="Прогресс и метрики"
        description="Визуальная история Индекса роста, распределение баллов и баланс сфер"
      />
      <MetricsClient data={data} />
    </div>
  );
}
