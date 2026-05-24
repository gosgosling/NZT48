import { StyleSheet } from "@react-pdf/renderer";

export const colors = {
  bg: "#ffffff",
  card: "#f8fafc",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#0f172a",
  textSubtle: "#475569",
  muted: "#64748b",
  primary: "#16a34a",
  yellow: "#ca8a04",
  red: "#dc2626",
  blue: "#2563eb",
  redSoft: "#fef2f2",
  redBorder: "#fecaca",
};

export const styles = StyleSheet.create({
  page: {
    backgroundColor: colors.bg,
    color: colors.text,
    paddingTop: 44,
    paddingBottom: 52,
    paddingHorizontal: 44,
    fontSize: 10,
    fontFamily: "Roboto",
    lineHeight: 1.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
    borderBottom: `1pt solid ${colors.border}`,
    paddingBottom: 16,
  },
  brand: {
    fontSize: 9,
    color: colors.muted,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 20,
    fontWeight: 700,
    marginTop: 4,
    color: colors.text,
  },
  subtitle: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  indexBlock: {
    alignItems: "flex-end",
    minWidth: 120,
    maxWidth: 140,
  },
  indexValue: {
    fontSize: 36,
    fontWeight: 700,
    color: colors.primary,
    lineHeight: 1.1,
  },
  indexLabel: {
    fontSize: 8,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 8,
    color: colors.text,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: colors.card,
    border: `1pt solid ${colors.border}`,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  cardWarning: {
    backgroundColor: colors.redSoft,
    border: `1pt solid ${colors.redBorder}`,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
  },
  col: {
    flex: 1,
  },
  kpiGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
    marginBottom: 8,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.card,
    border: `1pt solid ${colors.border}`,
    borderRadius: 8,
    padding: 10,
  },
  kpiLabel: {
    fontSize: 8,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: 700,
    color: colors.text,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    borderBottom: `0.5pt solid ${colors.border}`,
  },
  bullet: {
    width: 12,
    color: colors.muted,
    fontWeight: 700,
  },
  itemTitle: {
    flex: 1,
    color: colors.text,
  },
  itemMeta: {
    color: colors.muted,
    fontSize: 9,
  },
  badge: {
    fontSize: 8,
    padding: "2 5",
    borderRadius: 4,
    backgroundColor: colors.border,
    color: colors.textSubtle,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 44,
    right: 44,
    fontSize: 8,
    color: colors.muted,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTop: `1pt solid ${colors.border}`,
    paddingTop: 8,
  },
  zoneTag: {
    fontSize: 9,
    padding: "4 8",
    borderRadius: 4,
    marginTop: 8,
    color: "#ffffff",
    fontWeight: 700,
    textTransform: "lowercase",
  },
  indexDiff: {
    fontSize: 9,
    color: colors.muted,
    marginTop: 8,
    textAlign: "right",
  },
  sphereRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  sphereDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  sphereName: {
    width: 110,
    fontSize: 10,
    color: colors.text,
  },
  sphereBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  sphereBarFill: {
    height: 6,
  },
  sphereValue: {
    width: 40,
    textAlign: "right",
    fontSize: 9,
    color: colors.muted,
  },
  table: {
    width: "100%",
    border: `1pt solid ${colors.border}`,
    borderRadius: 6,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: `0.5pt solid ${colors.border}`,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderBottom: `1pt solid ${colors.borderStrong}`,
  },
  tableCell: {
    flex: 1,
    padding: 8,
    fontSize: 9,
    color: colors.text,
  },
  tableCellHeader: {
    flex: 1,
    padding: 8,
    fontSize: 8,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: 700,
  },
});

export function zoneColor(zone: "green" | "yellow" | "red"): string {
  if (zone === "green") return colors.primary;
  if (zone === "yellow") return colors.yellow;
  return colors.red;
}

export function zoneLabel(zone: "green" | "yellow" | "red"): string {
  if (zone === "green") return "РОСТ";
  if (zone === "yellow") return "СТАБИЛИЗАЦИЯ";
  return "ТОЧКА ОПОРЫ";
}

/** Текстовая оценка по индексу роста (0–100). */
export function indexRatingLabel(index: number): string {
  if (index < 20) return "плохо";
  if (index < 40) return "ниже среднего";
  if (index < 60) return "средне";
  if (index < 80) return "хорошо";
  return "отлично";
}
