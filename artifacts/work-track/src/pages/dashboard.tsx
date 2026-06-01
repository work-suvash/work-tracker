import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard, useTrends, useBySource, useIncome, useGoals, useRecurring } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp, Calendar, Repeat, Plus, RefreshCw, Download, BarChart2, Target } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar
} from "recharts";
import { format, formatDistanceToNow } from "date-fns";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useUser } from "@clerk/react";
import AddIncomeModal from "@/components/modals/add-income-modal";

const CHART_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#3b82f6", "#ec4899", "#8b5cf6"];
const trendTabs = ["Daily", "Weekly", "Monthly", "Yearly"] as const;
type TrendTab = typeof trendTabs[number];
const sourcePeriods = ["This Year", "Last Year", "All Time"] as const;
type SourcePeriod = typeof sourcePeriods[number];
const periodMap: Record<SourcePeriod, string> = { "This Year": "this_year", "Last Year": "last_year", "All Time": "all_time" };

export default function Dashboard() {
  const { formatCurrency } = useCurrency();
  const { user } = useUser();
  const [trendTab, setTrendTab] = useState<TrendTab>("Monthly");
  const [sourcePeriod, setSourcePeriod] = useState<SourcePeriod>("This Year");
  const [addOpen, setAddOpen] = useState(false);
  const [, setLocation] = useLocation();
  const currentYear = new Date().getFullYear();
  const periodKey = trendTab.toLowerCase() as "daily" | "weekly" | "monthly" | "yearly";

  const { data: summary, isLoading: summaryLoading } = useDashboard();
  const { data: trends, isLoading: trendsLoading } = useTrends(periodKey, currentYear);
  const { data: sources, isLoading: sourcesLoading } = useBySource(periodMap[sourcePeriod]);
  const { data: incomeList, isLoading: incomeLoading } = useIncome({ page: 1, limit: 6 });
  const { data: goals } = useGoals();
  const { data: recurring } = useRecurring();

  const recentItems = incomeList?.data?.slice(0, 6) ?? [];
  const upcomingRecurring = recurring?.filter(r => r.isActive).slice(0, 3) ?? [];
  const activeGoal = goals?.[0];
  const mom = summary?.monthOverMonthPercent ?? 0;
  const yoy = summary?.growthPercent ?? 0;

  function StatCard({ title, value, sub, icon: Icon, color, badge }: {
    title: string; value: string; sub?: string; icon: React.ElementType; color: string; badge?: string;
  }) {
    return (
      <Card className="bg-white dark:bg-card border border-border/60 shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start justify-between mb-2 sm:mb-3">
            <div className={`p-2 sm:p-2.5 rounded-xl ${color}`}>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </div>
            {badge && <Badge variant="secondary" className="text-xs font-medium">{badge}</Badge>}
          </div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight mb-0.5 sm:mb-1">{value}</div>
          <div className="text-xs sm:text-sm text-muted-foreground font-medium mb-0.5 sm:mb-1">{title}</div>
          {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
        </CardContent>
      </Card>
    );
  }

  if (summaryLoading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Skeleton className="h-7 w-48" />
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 sm:h-36 w-full rounded-xl" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-5">
          <Skeleton className="h-72 lg:col-span-3 rounded-xl" />
          <Skeleton className="h-72 lg:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Welcome back, {user?.firstName || "Alex"} 👋
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Here's your income overview</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)} className="flex-shrink-0 h-8 text-xs sm:text-sm sm:h-9">
          <Plus className="h-3.5 w-3.5 mr-1" /> Add
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="All Time" value={formatCurrency(summary?.totalAllTime ?? 0)} sub={`${yoy >= 0 ? "+" : ""}${yoy.toFixed(1)}% YoY`} icon={Wallet} color="bg-indigo-500" />
        <StatCard title="This Month" value={formatCurrency(summary?.thisMonthIncome ?? 0)} sub={`${mom >= 0 ? "+" : ""}${mom.toFixed(1)}% MoM`} icon={TrendingUp} color="bg-emerald-500" />
        <StatCard title="This Year" value={formatCurrency(summary?.thisYearIncome ?? 0)} sub={`${yoy >= 0 ? "+" : ""}${yoy.toFixed(1)}% vs last`} icon={Calendar} color="bg-blue-500" />
        <StatCard title="Recurring/Mo" value={formatCurrency(summary?.recurringMonthly ?? 0)} sub="Auto-adds monthly" icon={Repeat} color="bg-orange-500" badge="Auto" />
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Income Overview Chart */}
        <Card className="lg:col-span-3 bg-white dark:bg-card border border-border/60 shadow-sm">
          <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold">Income Overview</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-xs text-muted-foreground">Total</span>
                  <span className="text-xs font-bold text-primary">{formatCurrency(summary?.thisYearIncome ?? 0)}</span>
                  {yoy >= 0
                    ? <span className="text-xs text-emerald-500 flex items-center gap-0.5"><ArrowUpRight className="h-3 w-3"/>{yoy.toFixed(1)}%</span>
                    : <span className="text-xs text-rose-500 flex items-center gap-0.5"><ArrowDownRight className="h-3 w-3"/>{Math.abs(yoy).toFixed(1)}%</span>}
                </div>
              </div>
              <div className="flex bg-muted/50 rounded-lg p-0.5 gap-0.5 w-fit">
                {trendTabs.map(t => (
                  <button key={t} onClick={() => setTrendTab(t)}
                    className={`px-2 sm:px-3 py-1 text-xs font-medium rounded-md transition-colors ${trendTab === t ? "bg-white dark:bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}>
                    {t.slice(0,3)}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-4">
            <div className="h-[180px] sm:h-[240px]">
              {trendsLoading ? <Skeleton className="h-full w-full" /> : trends && trends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} dy={8} interval="preserveStartEnd" />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} width={45} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} formatter={(v: number) => [formatCurrency(v), "Income"]} />
                    <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2.5} fill="url(#colorIncome)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm text-center px-4">No data yet — add your first income entry</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Income by Source */}
        <Card className="lg:col-span-2 bg-white dark:bg-card border border-border/60 shadow-sm">
          <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">By Source</CardTitle>
              <select value={sourcePeriod} onChange={e => setSourcePeriod(e.target.value as SourcePeriod)}
                className="text-xs bg-muted/50 border-0 rounded-lg px-2 py-1 text-muted-foreground">
                {sourcePeriods.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4">
            {sourcesLoading ? <Skeleton className="h-[200px] w-full" /> : sources && sources.length > 0 ? (
              <div className="space-y-3">
                <div className="h-[130px] sm:h-[150px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={sources} cx="50%" cy="50%" innerRadius={40} outerRadius={58} paddingAngle={2} dataKey="total" nameKey="sourceName">
                        {sources.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5">
                  {sources.slice(0, 4).map((s, i) => (
                    <div key={s.sourceId} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="text-muted-foreground truncate max-w-[80px] sm:max-w-[100px]">{s.sourceName}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="font-medium">{formatCurrency(s.total)}</span>
                        <span className="text-muted-foreground w-9 text-right">{s.percent.toFixed(0)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="w-full text-xs h-8" onClick={() => setLocation("/analytics")}>View All Sources</Button>
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent Income */}
        <Card className="bg-white dark:bg-card border border-border/60 shadow-sm">
          <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Recent Income</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-primary h-7 px-2" onClick={() => setLocation("/income")}>View All</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 sm:space-y-3 px-4 sm:px-6 pb-4">
            {incomeLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-11 w-full" />) :
              recentItems.length > 0 ? recentItems.map(item => (
                <div key={item.id} className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${item.sourceColor || "#6366f1"}20` }}>
                    <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: item.sourceColor || "#6366f1" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-medium truncate">{item.description}</p>
                      {item.isRecurring && <Badge variant="secondary" className="text-[9px] sm:text-[10px] h-3.5 sm:h-4 px-1 flex-shrink-0">R</Badge>}
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">{item.sourceName} · {format(new Date(item.date), "MMM d")}</p>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-emerald-600 flex-shrink-0">+{formatCurrency(Number(item.amount))}</span>
                </div>
              )) : (
                <div className="py-6 text-center text-muted-foreground text-sm">No income recorded yet</div>
              )}
          </CardContent>
        </Card>

        {/* Trend Analysis */}
        <Card className="bg-white dark:bg-card border border-border/60 shadow-sm overflow-hidden">
          <CardHeader className="pb-2 px-4 sm:px-6 pt-4 sm:pt-5">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Trend Analysis</CardTitle>
                <p className="text-[10px] text-muted-foreground mt-0.5">Monthly performance this year</p>
              </div>
              <span className="text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-100 dark:border-indigo-900">{currentYear}</span>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4 space-y-3">
            {/* Stat tiles */}
            <div className="grid grid-cols-2 gap-2">
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 p-3 text-white">
                <div className="absolute -right-3 -top-3 w-14 h-14 bg-white/10 rounded-full" />
                <p className="text-[9px] font-medium uppercase tracking-wider text-indigo-100">Avg Monthly</p>
                <p className="text-base sm:text-lg font-bold mt-0.5 leading-tight">{formatCurrency(summary?.averageMonthly ?? 0)}</p>
              </div>
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-3 text-white">
                <div className="absolute -right-3 -top-3 w-14 h-14 bg-white/10 rounded-full" />
                <p className="text-[9px] font-medium uppercase tracking-wider text-emerald-100">Best Month</p>
                <p className="text-[9px] text-emerald-200 mt-0.5">{summary?.highestMonth ?? "—"}</p>
                <p className="text-base sm:text-lg font-bold leading-tight">{formatCurrency(summary?.highestMonthAmount ?? 0)}</p>
              </div>
            </div>

            {/* Bar Chart */}
            <div className="h-[100px] sm:h-[115px]">
              {trends && trends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#818cf8" stopOpacity={0.6} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }} interval={1} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))", radius: 4 }}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "10px", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
                      formatter={(v: number) => [formatCurrency(v), "Income"]}
                    />
                    <Bar dataKey="total" fill="url(#barGrad)" radius={[4, 4, 2, 2]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <Skeleton className="h-full w-full rounded-lg" />}
            </div>

            {/* Footer stats */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${yoy >= 0 ? "bg-emerald-50 dark:bg-emerald-950/30" : "bg-rose-50 dark:bg-rose-950/30"}`}>
                  {yoy >= 0
                    ? <ArrowUpRight className="h-3 w-3 text-emerald-500" />
                    : <ArrowDownRight className="h-3 w-3 text-rose-500" />}
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase tracking-wider">YoY Growth</p>
                  <p className={`text-xs font-bold ${yoy >= 0 ? "text-emerald-500" : "text-rose-500"}`}>{yoy >= 0 ? "+" : ""}{Math.abs(yoy).toFixed(1)}%</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                  <TrendingUp className="h-3 w-3 text-blue-500" />
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Projected</p>
                  <p className="text-xs font-bold">{formatCurrency(summary?.projectedYearly ?? 0)}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="space-y-3 sm:space-y-4">
          {/* Income Goal */}
          <Card className="bg-white dark:bg-card border border-border/60 shadow-sm">
            <CardHeader className="pb-1.5 sm:pb-2 px-4 sm:px-6 pt-3 sm:pt-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Income Goal</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs h-7 text-primary px-2" onClick={() => setLocation("/goals")}>Edit</Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 sm:px-6 pb-3 sm:pb-4">
              {activeGoal ? (
                <div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-lg sm:text-xl font-bold">{formatCurrency(activeGoal.currentAmount)}</span>
                    <span className="text-xs sm:text-sm text-muted-foreground">/ {formatCurrency(activeGoal.targetAmount)}</span>
                  </div>
                  <Progress value={activeGoal.progressPercent} className="h-2 mb-1.5" />
                  <div className="flex items-center justify-between text-[10px] sm:text-xs">
                    <span className="text-muted-foreground">{activeGoal.progressPercent.toFixed(1)}% reached</span>
                    <span className="text-emerald-500 font-medium">🚀 Keep going!</span>
                  </div>
                </div>
              ) : (
                <div className="py-1 text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-2">No goal set yet</p>
                  <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setLocation("/goals")}><Plus className="h-3 w-3 mr-1" />Create Goal</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Recurring */}
          <Card className="bg-white dark:bg-card border border-border/60 shadow-sm">
            <CardHeader className="pb-1.5 sm:pb-2 px-4 sm:px-6 pt-3 sm:pt-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs sm:text-sm font-semibold">Upcoming Recurring</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs h-7 text-primary px-2" onClick={() => setLocation("/recurring")}>All</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 px-4 sm:px-6 pb-3 sm:pb-4">
              {upcomingRecurring.length > 0 ? upcomingRecurring.map(r => (
                <div key={r.id} className="flex items-center gap-2">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 flex items-center justify-center flex-shrink-0">
                    <Repeat className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-indigo-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{r.description}</p>
                    <p className="text-[10px] text-muted-foreground">{r.sourceName}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-bold">{formatCurrency(Number(r.amount))}</p>
                    {r.nextDate && <p className="text-[10px] text-primary">In {formatDistanceToNow(new Date(r.nextDate))}</p>}
                  </div>
                </div>
              )) : (
                <p className="text-xs text-muted-foreground py-1 text-center">No recurring income set up</p>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="bg-white dark:bg-card border border-border/60 shadow-sm">
            <CardHeader className="pb-1.5 sm:pb-2 px-4 sm:px-6 pt-3 sm:pt-4">
              <CardTitle className="text-xs sm:text-sm font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="px-4 sm:px-6 pb-3 sm:pb-4">
              <div className="grid grid-cols-4 gap-2">
                {[
                  { icon: Plus, label: "Add Income", action: () => setAddOpen(true), color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-950/20" },
                  { icon: RefreshCw, label: "Recurring", action: () => setLocation("/recurring"), color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" },
                  { icon: BarChart2, label: "Analytics", action: () => setLocation("/analytics"), color: "text-orange-500 bg-orange-50 dark:bg-orange-950/20" },
                  { icon: Download, label: "Export", action: () => setLocation("/analytics"), color: "text-blue-500 bg-blue-50 dark:bg-blue-950/20" },
                ].map(({ icon: Icon, label, action, color }) => (
                  <button key={label} onClick={action} className="flex flex-col items-center gap-1 group">
                    <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center ${color} group-hover:scale-105 transition-transform`}>
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-muted-foreground text-center leading-tight">{label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AddIncomeModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
