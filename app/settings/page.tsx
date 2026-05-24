import { PageHeader } from "@/components/layout/page-header";
import { SettingsClient } from "@/components/settings/settings-client";
import { getSettingsData } from "@/lib/queries/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const data = await getSettingsData();
  return (
    <div>
      <PageHeader
        title="Настройки системы"
        description="Сферы жизни, правила начисления баллов, плановые максимумы и бэкап данных"
      />
      <SettingsClient initial={data} />
    </div>
  );
}
