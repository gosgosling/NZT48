import { Document, Page, Text, View } from "@react-pdf/renderer";
import { styles, colors, zoneColor, indexRatingLabel } from "./common";
import { SpheresMiniBars, Footer } from "./weekly";
import type { ReportPayload } from "./report-data";

export function QuarterlyReportDoc({ data }: { data: ReportPayload }) {
  const indexDiff = data.index.index - data.previousIndex.index;
  const majorCount = data.completed.filter((c) => c.isMajor).length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>NZT48 · Цех роста</Text>
            <Text style={styles.title}>Квартальный отчёт</Text>
            <Text style={styles.subtitle}>
              {data.period.label} · {data.period.start} — {data.period.end}
            </Text>
          </View>
          <View style={styles.indexBlock}>
            <Text style={styles.indexLabel}>Индекс квартала</Text>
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
              {indexDiff} к прошлому кварталу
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
            <Text style={styles.kpiLabel}>Этапы (★)</Text>
            <Text style={styles.kpiValue}>{majorCount}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Микро-дедлайны</Text>
            <Text style={styles.kpiValue}>
              {data.completed.length - majorCount}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Стрик</Text>
            <Text style={styles.kpiValue}>{data.streak.current}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Баланс сфер за квартал</Text>
          <View style={styles.card}>
            <SpheresMiniBars data={data} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Распределение баллов по типам</Text>
          <View style={styles.card}>
            {data.actionBreakdown.map((a, i) => (
              <View key={i} style={styles.listItem}>
                <Text style={styles.itemTitle}>{a.action}</Text>
                <Text style={styles.itemMeta}>{a.count} раз</Text>
                <Text
                  style={[
                    styles.itemMeta,
                    { marginLeft: 12, color: a.points >= 0 ? colors.primary : colors.red },
                  ]}
                >
                  {a.points >= 0 ? "+" : ""}
                  {a.points}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Footer data={data} />
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Закрытые этапы и микро-дедлайны</Text>
          <View style={styles.card}>
            {data.completed.length === 0 ? (
              <Text style={styles.itemMeta}>За квартал ничего не закрыто.</Text>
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
            <Text style={styles.sectionTitle}>Что мешало (паттерны)</Text>
            <View style={styles.card}>
              {data.missed.map((m, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>·</Text>
                  <Text style={styles.itemTitle}>{m.title}</Text>
                  <Text style={styles.itemMeta}>{m.reason ?? "без причины"}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Выводы для следующего квартала</Text>
          <View style={styles.card}>
            <Text style={styles.itemMeta}>
              {data.reflection ??
                "Опишите выводы вручную после прочтения отчёта — что усилить, что упростить, что отбросить."}
            </Text>
          </View>
        </View>

        <Footer data={data} />
      </Page>
    </Document>
  );
}
