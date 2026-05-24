import { Document, Page, Text, View } from "@react-pdf/renderer";
import { styles, colors, zoneColor, indexRatingLabel } from "./common";
import type { ReportPayload } from "./report-data";

export function WeeklyReportDoc({ data }: { data: ReportPayload }) {
  const periodLabel = `${data.period.start} - ${data.period.end}`;
  const indexDiff = data.index.index - data.previousIndex.index;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>NZT48 · Цех роста</Text>
            <Text style={styles.title}>Еженедельный отчёт</Text>
            <Text style={styles.subtitle}>
              {data.period.label} · {periodLabel}
            </Text>
          </View>
          <View style={styles.indexBlock}>
            <Text style={styles.indexLabel}>Индекс роста</Text>
            <Text style={[styles.indexValue, { color: zoneColor(data.index.zone) }]}>
              {data.index.index}
            </Text>
            <View
              style={[
                styles.zoneTag,
                { backgroundColor: zoneColor(data.index.zone) },
              ]}
            >
              <Text>{indexRatingLabel(data.index.index)}</Text>
            </View>
            <Text style={styles.indexDiff}>
              {indexDiff >= 0 ? "+" : ""}
              {indexDiff} к прошлой неделе
            </Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Баллы / план</Text>
            <Text style={styles.kpiValue}>
              {data.index.points} / {data.index.max}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Стрик</Text>
            <Text style={styles.kpiValue}>
              {data.streak.current} дн.
            </Text>
            <Text style={styles.itemMeta}>Лучший: {data.streak.best}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Завершено</Text>
            <Text style={styles.kpiValue}>{data.completed.length}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Штрафы</Text>
            <Text style={[styles.kpiValue, { color: colors.red }]}>
              {data.index.negative}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Что сделано</Text>
          <View style={styles.card}>
            {data.completed.length === 0 ? (
              <Text style={styles.itemMeta}>На этой неделе ничего не закрыто.</Text>
            ) : (
              data.completed.map((c, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>{c.isMajor ? "★" : "·"}</Text>
                  <Text style={styles.itemTitle}>{c.title}</Text>
                  <Text style={styles.itemMeta}>{c.sphereName}</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 8 }]}>{c.date}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {data.missed.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Пропуски и переносы</Text>
            <View style={styles.card}>
              {data.missed.map((m, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>·</Text>
                  <Text style={styles.itemTitle}>{m.title}</Text>
                  <Text style={styles.itemMeta}>
                    {m.oldDue}
                    {m.newDue ? ` → ${m.newDue}` : " (без переноса)"}
                  </Text>
                </View>
              ))}
              {data.missed.some((m) => m.reason) && (
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.sectionTitle}>Причины</Text>
                  {data.missed
                    .filter((m) => m.reason)
                    .map((m, i) => (
                      <Text key={i} style={[styles.itemMeta, { marginTop: 2 }]}>
                        • {m.title}: {m.reason}
                      </Text>
                    ))}
                </View>
              )}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Баланс сфер за неделю</Text>
          <View style={styles.card}>
            <SpheresMiniBars data={data} />
          </View>
        </View>

        {data.reflection && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Рефлексия</Text>
            <View style={styles.card}>
              <Text>{data.reflection}</Text>
            </View>
          </View>
        )}

        <Footer data={data} />
      </Page>

      {data.upcoming.length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Цели на следующую неделю</Text>
            <View style={styles.card}>
              {data.upcoming.map((u, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>{u.isMajor ? "★" : "·"}</Text>
                  <Text style={styles.itemTitle}>{u.title}</Text>
                  <Text style={styles.itemMeta}>{u.sphereName}</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 8 }]}>{u.dueDate}</Text>
                </View>
              ))}
            </View>
          </View>
          <Footer data={data} />
        </Page>
      )}
    </Document>
  );
}

export function SpheresMiniBars({ data }: { data: ReportPayload }) {
  const map = new Map(data.sphereBreakdown.map((s) => [s.sphereId, s.points]));
  const max = Math.max(10, ...data.sphereBreakdown.map((s) => s.points));
  return (
    <>
      {data.allSpheres.map((s) => {
        const points = map.get(s.id) ?? 0;
        const pct = Math.round((points / max) * 100);
        return (
          <View key={s.id} style={styles.sphereRow}>
            <View
              style={[styles.sphereDot, { backgroundColor: `hsl(${s.color})` }]}
            />
            <Text style={styles.sphereName}>{s.name}</Text>
            <View style={styles.sphereBar}>
              <View
                style={[
                  styles.sphereBarFill,
                  { width: `${Math.max(2, pct)}%`, backgroundColor: `hsl(${s.color})` },
                ]}
              />
            </View>
            <Text style={styles.sphereValue}>{points}</Text>
          </View>
        );
      })}
    </>
  );
}

export function Footer({ data }: { data: ReportPayload }) {
  return (
    <View style={styles.footer}>
      <Text>NZT48 · {data.period.label}</Text>
      <Text>Сгенерировано {new Date().toLocaleString("ru-RU")}</Text>
    </View>
  );
}
