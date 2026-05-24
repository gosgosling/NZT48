"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import type { MetricsData } from "@/lib/queries/metrics";

const PIE_COLORS = [
  "hsl(142 71% 45%)",
  "hsl(199 89% 48%)",
  "hsl(45 93% 58%)",
  "hsl(262 83% 62%)",
  "hsl(339 82% 60%)",
  "hsl(24 95% 53%)",
];

export function MetricsClient({ data }: { data: MetricsData }) {
  if (data.isEmpty) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <CardTitle className="text-lg">Пока нет данных для графиков</CardTitle>
          <CardDescription className="max-w-md">
            Здесь появится история индекса и баланс сфер после чекинов, выполненных задач
            и привычек. Старые баллы от удалённых целей не учитываются.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Индекс роста — 12 недель</CardTitle>
          <CardDescription>
            Линия — индекс. Зелёная — порог «потока», жёлтая — «стабилизация».
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.weeklyIndex}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis
                domain={[0, 100]}
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <ReferenceLine y={80} stroke="hsl(var(--zone-green))" strokeDasharray="3 3" />
              <ReferenceLine y={50} stroke="hsl(var(--zone-yellow))" strokeDasharray="3 3" />
              <Line
                type="monotone"
                dataKey="index"
                stroke="hsl(var(--primary))"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Распределение баллов по действиям</CardTitle>
            <CardDescription>За последние 12 недель</CardDescription>
          </CardHeader>
          <CardContent>
            {data.actionDistribution.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Нет данных. Закройте микро-дедлайны во вкладке «Мои цели».
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.actionDistribution}
                    dataKey="points"
                    nameKey="action"
                    outerRadius={90}
                    label={(e) => `${e.action}: ${e.points}`}
                  >
                    {data.actionDistribution.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Баланс сфер жизни</CardTitle>
            <CardDescription>Сумма баллов по каждой сфере</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={data.sphereBalance}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis
                  dataKey="sphere"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                />
                <Radar
                  dataKey="points"
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.4}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Баллы по сферам — сравнение</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.sphereBalance}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis
                dataKey="sphere"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
              />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="points" radius={[6, 6, 0, 0]}>
                {data.sphereBalance.map((s, i) => (
                  <Cell key={i} fill={`hsl(${s.color})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
