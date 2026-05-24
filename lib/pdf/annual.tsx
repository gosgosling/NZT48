import { Document, Page, Text, View } from "@react-pdf/renderer";
import { styles, colors, zoneColor, indexRatingLabel } from "./common";
import { SpheresMiniBars, Footer } from "./weekly";
import type { ReportPayload } from "./report-data";

export function AnnualReportDoc({ data }: { data: ReportPayload }) {
  const majorCount = data.completed.filter((c) => c.isMajor).length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>NZT48 · Цех роста</Text>
            <Text style={styles.title}>Годовой отчёт</Text>
            <Text style={styles.subtitle}>
              {data.period.label} · {data.period.start} — {data.period.end}
            </Text>
          </View>
          <View style={styles.indexBlock}>
            <Text style={styles.indexLabel}>Индекс года</Text>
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
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Всего баллов</Text>
            <Text style={styles.kpiValue}>{data.index.points}</Text>
            <Text style={styles.itemMeta}>план: {data.index.max}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Крупных этапов</Text>
            <Text style={styles.kpiValue}>{majorCount}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Микро-дедлайнов</Text>
            <Text style={styles.kpiValue}>
              {data.completed.length - majorCount}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Лучшая цепочка</Text>
            <Text style={styles.kpiValue}>{data.streak.best}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Баланс жизни за год</Text>
          <View style={styles.card}>
            <SpheresMiniBars data={data} />
          </View>
        </View>

        <Footer data={data} />
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Главные достижения года</Text>
          <View style={styles.card}>
            {data.completed
              .filter((c) => c.isMajor)
              .slice(0, 20)
              .map((c, i) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.bullet}>★</Text>
                  <Text style={styles.itemTitle}>{c.title}</Text>
                  <Text style={styles.itemMeta}>{c.sphereName}</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 8 }]}>{c.date}</Text>
                </View>
              ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Распределение усилий</Text>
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
          <Text style={styles.sectionTitle}>Сферы: рост и стагнация</Text>
          <View style={styles.card}>
            {data.allSpheres.map((s) => {
              const points =
                data.sphereBreakdown.find((b) => b.sphereId === s.id)?.points ?? 0;
              const status =
                points > data.totalPoints / data.allSpheres.length
                  ? "выше среднего"
                  : points > 0
                    ? "ниже среднего"
                    : "застой";
              const statusColor =
                status === "выше среднего"
                  ? colors.primary
                  : status === "ниже среднего"
                    ? colors.yellow
                    : colors.red;
              return (
                <View key={s.id} style={styles.listItem}>
                  <View
                    style={[
                      styles.sphereDot,
                      { backgroundColor: `hsl(${s.color})`, marginRight: 8 },
                    ]}
                  />
                  <Text style={styles.itemTitle}>{s.name}</Text>
                  <Text style={styles.itemMeta}>{points} б.</Text>
                  <Text style={[styles.itemMeta, { marginLeft: 12, color: statusColor }]}>
                    {status}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Выводы и цели на следующий год</Text>
          <View style={styles.card}>
            <Text style={styles.itemMeta}>
              {data.reflection ??
                "Заполните рефлексию года через чекин — этот блок подтянет ваш текст."}
            </Text>
          </View>
        </View>

        <Footer data={data} />
      </Page>
    </Document>
  );
}
