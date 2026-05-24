import { PageHeader } from "@/components/layout/page-header";
import { CalendarClient } from "@/components/calendar/calendar-client";
import { getCalendarData } from "@/lib/queries/calendar";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const data = await getCalendarData();
  return (
    <div>
      <PageHeader
        title="Календарь дедлайнов"
        description="Все микро- и крупные дедлайны на одной шкале. Переносите с комментарием — без штрафа"
      />
      <CalendarClient data={data} />
    </div>
  );
}
