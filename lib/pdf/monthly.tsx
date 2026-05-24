import { Document, Page, Text, View } from "@react-pdf/renderer";
import { styles, colors, zoneColor, indexRatingLabel } from "./common";
import { SpheresMiniBars, Footer } from "./weekly";
import type { ReportPayload } from "./report-data";

export function MonthlyReportDoc({ data }: { data: ReportPayload }) {
  const indexDiff = data.index.index - data.previousIndex.index;

  const topAchievements = [...data.completed]
    .sort((a, b) => Number(b.isMajor) - Number(a.isMajor))
    .slice(0, 3);

  const topProblems = data.missed.slice(0, 3);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>NZT48 · Цех роста</Text>
            <Text style={styles.title}>Ежемесячный отчёт</Text>
            <Text style={styles.subtitle}>
              {data.period.label} · {data.period.start} — {data.period.end}
            </Text>
          </View>
          <View style={styles.indexBlock}>
            <Text style={styles.indexLabel}>Индекс месяца</Text>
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
            <Text style={[styles.itemMeta, { marginTop: 6 }]}>
              {indexDiff >= 0 ? "+" : ""}
              {indexDiff} к прошлому месяцу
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
            <Text style={styles.kpiLabel}>Закрыто</Text>
            <Text style={styles.kpiValue}>{data.completed.length}</Text>
            <Text style={styles.itemMeta}>
              {data.completed.filter((c) => c.isMajor).length} крупных
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Стрик</Text>
            <Text style={styles.kpiValue}>{data.streak.current}</Text>
            <Text style={styles.itemMeta}>лучший: {data.streak.best}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Штрафы</Text>
            <Text style={[styles.kpiValue, { color: colors.red }]}>
              {data.index.negative}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Топ-3 достижения</Text>
          <View style={styles.card}>
            {topAchievements.length === 0 ? (
              <Text style={styles.itemMeta}>Месяц без достижений.</Text>
            ) : (
              topAchievements.map((c, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>{c.isMajor ? "★" : "·"}</Text>
                  <Text style={styles.itemTitle}>{c.title}</Text>
                  <Text style={styles.itemMeta}>{c.sphereName}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {topProblems.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Топ-3 узких места</Text>
            <View style={styles.card}>
              {topProblems.map((m, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>·</Text>
                  <Text style={styles.itemTitle}>{m.title}</Text>
                  <Text style={styles.itemMeta}>
                    {m.reason ?? "без причины"}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Баланс сфер</Text>
          <View style={styles.card}>
            <SpheresMiniBars data={data} />
          </View>
        </View>

        <Footer data={data} />
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Распределение баллов по действиям</Text>
          <View style={styles.card}>
            {data.actionBreakdown.length === 0 ? (
              <Text style={styles.itemMeta}>Нет данных по действиям.</Text>
            ) : (
              data.actionBreakdown.map((a, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.itemTitle}>{a.action}</Text>
                  <Text style={styles.itemMeta}>{a.count} раз</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 12, color: colors.primary }]}>
                    {a.points >= 0 ? "+" : ""}
                    {a.points}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>

        {data.reflection && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Рефлексия месяца</Text>
            <View style={styles.card}>
              <Text>{data.reflection}</Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Что в работе на следующий месяц</Text>
          <View style={styles.card}>
            {data.upcoming.length === 0 ? (
              <Text style={styles.itemMeta}>Нет ближайших дедлайнов.</Text>
            ) : (
              data.upcoming.map((u, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>{u.isMajor ? "★" : "·"}</Text>
                  <Text style={styles.itemTitle}>{u.title}</Text>
                  <Text style={styles.itemMeta}>{u.sphereName}</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 8 }]}>{u.dueDate}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        <Footer data={data} />
      </Page>
    </Document>
  );
}
