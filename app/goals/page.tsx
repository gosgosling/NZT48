import { PageHeader } from "@/components/layout/page-header";
import { GoalsClient } from "@/components/goals/goals-client";
import { getGoalsPageData } from "@/lib/queries/goals";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const data = await getGoalsPageData();
  return (
    <div>
      <PageHeader
        title="Мои цели"
        description="Задачи на неделю и квартал — с кнопкой «Готово». Цели (год/квартал) — во вкладке «Цели»."
      />
      <GoalsClient initial={data} />
    </div>
  );
}
