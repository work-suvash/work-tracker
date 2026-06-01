import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useMonthly, useTrends, useBySource, useDashboard } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { ArrowUpRight, ArrowDownRight, Download } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from "recharts";

const COLORS = ["#6366f1","#10b981","#f59e0b","#3b82f6","#ec4899","#8b5cf6","#ef4444","#14b8a6"];
const YEARS = [new Date().getFullYear(), new Date().getFullYear()-1, new Date().getFullYear()-2];

export default function Analytics() {
  const { formatCurrency } = useCurrency();
  const [year, setYear] = useState(new Date().getFullYear());
  const [sourcePeriod, setSourcePeriod] = useState("this_year");

  const { data: summary } = useDashboard();
  const { data: monthly, isLoading: monthlyLoading } = useMonthly(year);
  const { data: bySource, isLoading: sourceLoading } = useBySource(sourcePeriod);
  const { data: trends, isLoading: trendsLoading } = useTrends("monthly", year);
  const { data: prevTrends } = useTrends("monthly", year-1);

  const combined = trends?.map((t, i) => ({ label: t.label, thisYear: t.total, lastYear: prevTrends?.[i]?.total ?? 0 })) ?? [];
  const totalYear = monthly?.reduce((s, m) => s + m.total, 0) ?? 0;
  const avgMonthly = monthly ? totalYear / 12 : 0;
  const bestMonth = monthly?.reduce((best, m) => m.total > (best?.total ?? 0) ? m : best, monthly[0]);
  const yoy = summary?.growthPercent ?? 0;

  const handleExport = () => {
    const rows = monthly ?? [];
    const csv = ["Month,Year,Total", ...rows.map(r => `${r.label},${r.year},${r.total}`)].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `analytics-${year}.csv`; a.click();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Deep insights into your income</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-muted/50 rounded-lg p-0.5 gap-0.5">
            {YEARS.map(y => (
              <button key={y} onClick={() => setYear(y)}
                className={`px-2.5 sm:px-3 py-1 text-xs font-medium rounded-md transition-colors ${year===y ? "bg-white dark:bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
                {y}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={handleExport} className="h-8 text-xs">
            <Download className="h-3.5 w-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {[
          { label: "Total Income", value: formatCurrency(totalYear), sub: String(year), delta: yoy, icon: "💰" },
          { label: "Monthly Average", value: formatCurrency(avgMonthly), sub: "this year", icon: "📈" },
          { label: "Best Month", value: bestMonth?.label ?? "—", sub: formatCurrency(bestMonth?.total ?? 0), icon: "🏆" },
          { label: "YoY Growth", value: `${yoy >= 0 ? "+" : ""}${yoy.toFixed(1)}%`, sub: "vs last year", delta: yoy, icon: "📊" },
        ].map(({ label, value, sub, delta, icon }) => (
          <Card key={label} className="bg-white dark:bg-card border-border/60 shadow-sm">
            <CardContent className="p-3 sm:p-5">
              <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                <span className="text-lg sm:text-xl">{icon}</span>
                {delta !== undefined && (
                  delta >= 0
                    ? <span className="text-xs text-emerald-500 flex items-center"><ArrowUpRight className="h-3 w-3"/>{Math.abs(delta).toFixed(1)}%</span>
                    : <span className="text-xs text-rose-500 flex items-center"><ArrowDownRight className="h-3 w-3"/>{Math.abs(delta).toFixed(1)}%</span>
                )}
              </div>
              <p className="text-base sm:text-xl font-bold">{value}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">{label} · {sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly Comparison Bar */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
            <CardTitle className="text-sm font-semibold">Monthly Income — {year} vs {year-1}</CardTitle>
            <div className="flex items-center gap-3 sm:gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-indigo-500"/>{year}</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-indigo-200"/>{year-1}</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-2 sm:px-6 pb-4 sm:pb-6">
          <div className="h-[200px] sm:h-[260px]">
            {monthlyLoading ? <Skeleton className="h-full w-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={combined} margin={{ left: -20, right: 0, top: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} width={42} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }}
                    formatter={(v: number, name: string) => [formatCurrency(v), name === "thisYear" ? year : year-1]} />
                  <Bar dataKey="thisYear" fill="#6366f1" radius={[3,3,0,0]} maxBarSize={24} />
                  <Bar dataKey="lastYear" fill="#c7d2fe" radius={[3,3,0,0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Trend line + Source Pie */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3 bg-white dark:bg-card border-border/60 shadow-sm">
          <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <CardTitle className="text-sm font-semibold">Income Trend — {year}</CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-4 sm:pb-6">
            <div className="h-[180px] sm:h-[220px]">
              {trendsLoading ? <Skeleton className="h-full w-full" /> : trends && trends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ left: -20, right: 0, top: 5, bottom: 0 }}>
                    <defs>
                      <linearGradient id="analyticsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} width={42} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} formatter={(v: number) => [formatCurrency(v), "Income"]} />
                    <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2.5} fill="url(#analyticsGrad)" dot={{ fill: "#6366f1", r: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">No data for {year}</div>}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-white dark:bg-card border-border/60 shadow-sm">
          <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Income by Source</CardTitle>
              <select className="text-xs bg-muted/50 border-0 rounded-lg px-2 py-1 text-muted-foreground" value={sourcePeriod} onChange={e => setSourcePeriod(e.target.value)}>
                <option value="this_year">This Year</option>
                <option value="last_year">Last Year</option>
                <option value="all_time">All Time</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
            {sourceLoading ? <Skeleton className="h-[200px] w-full" /> : bySource && bySource.length > 0 ? (
              <div className="space-y-2">
                <div className="h-[130px] sm:h-[140px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={bySource} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={2} dataKey="total" nameKey="sourceName">
                        {bySource.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} formatter={(v: number) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto">
                  {bySource.map((s, i) => (
                    <div key={s.sourceId} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-xs text-muted-foreground flex-1 truncate">{s.sourceName}</span>
                      <span className="text-xs font-semibold">{formatCurrency(s.total)}</span>
                      <span className="text-xs text-muted-foreground w-9 text-right">{s.percent.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
