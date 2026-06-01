import { Router } from "express";
import { eq, and, gte, lt, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { incomeTable, sourcesTable, recurringIncomeTable, notificationsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

async function sumIncome(userId: string, startDate?: string, endDate?: string): Promise<number> {
  const conditions = [eq(incomeTable.userId, userId)];
  if (startDate) conditions.push(gte(incomeTable.date, startDate));
  if (endDate) conditions.push(lt(incomeTable.date, endDate));
  const [{ total }] = await db
    .select({ total: sql<string>`coalesce(sum(amount::numeric), 0)` })
    .from(incomeTable)
    .where(and(...conditions));
  return parseFloat(total);
}

router.get("/dashboard", requireAuth, async (req, res) => {
  const userId = req.userId;
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split("T")[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
  const thisYearStart = new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0];
  const thisYearEnd = new Date(now.getFullYear() + 1, 0, 1).toISOString().split("T")[0];
  const lastYearStart = new Date(now.getFullYear() - 1, 0, 1).toISOString().split("T")[0];

  const [totalAllTime, thisMonth, lastMonth, thisYear, lastYear] = await Promise.all([
    sumIncome(userId),
    sumIncome(userId, thisMonthStart, thisMonthEnd),
    sumIncome(userId, lastMonthStart, thisMonthStart),
    sumIncome(userId, thisYearStart, thisYearEnd),
    sumIncome(userId, lastYearStart, thisYearStart),
  ]);

  const [recurringRows, allThisYear, [{ unreadCount }]] = await Promise.all([
    db.select({ amount: recurringIncomeTable.amount }).from(recurringIncomeTable)
      .where(and(eq(recurringIncomeTable.userId, userId), eq(recurringIncomeTable.isActive, true))),
    db.select({ date: incomeTable.date, amount: incomeTable.amount }).from(incomeTable)
      .where(and(eq(incomeTable.userId, userId), gte(incomeTable.date, thisYearStart), lt(incomeTable.date, thisYearEnd))),
    db.select({ unreadCount: sql<number>`count(*)::int` }).from(notificationsTable)
      .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.isRead, false))),
  ]);

  const recurringMonthly = recurringRows.reduce((s, r) => s + parseFloat(String(r.amount)), 0);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthTotals = new Array(12).fill(0);
  for (const r of allThisYear) monthTotals[new Date(r.date).getMonth()] += parseFloat(String(r.amount));

  let highestMonth: string | null = null;
  let highestMonthAmount: number | null = null;
  for (let i = 0; i < 12; i++) {
    if (monthTotals[i] > 0 && (highestMonthAmount === null || monthTotals[i] > highestMonthAmount)) {
      highestMonthAmount = monthTotals[i]; highestMonth = months[i];
    }
  }

  const monthsInYear = now.getMonth() + 1;
  const averageMonthly = monthsInYear > 0 ? thisYear / monthsInYear : 0;

  res.json({
    totalAllTime, thisMonthIncome: thisMonth, thisYearIncome: thisYear, recurringMonthly,
    growthPercent: lastYear > 0 ? ((thisYear - lastYear) / lastYear) * 100 : 0,
    monthOverMonthPercent: lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0,
    projectedYearly: averageMonthly * 12, unreadNotifications: unreadCount ?? 0,
    highestMonth, highestMonthAmount, averageMonthly,
  });
});

router.get("/monthly", requireAuth, async (req, res) => {
  const year = parseInt(String(req.query.year || new Date().getFullYear()));
  const rows = await db.select({ date: incomeTable.date, amount: incomeTable.amount })
    .from(incomeTable)
    .where(and(eq(incomeTable.userId, req.userId), gte(incomeTable.date, `${year}-01-01`), lt(incomeTable.date, `${year + 1}-01-01`)));
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const byMonth = new Array(12).fill(0);
  for (const r of rows) byMonth[new Date(r.date).getMonth()] += parseFloat(String(r.amount));
  res.json(months.map((label, i) => ({ month: i + 1, year, label, total: byMonth[i] })));
});

router.get("/by-source", requireAuth, async (req, res) => {
  const period = (req.query.period as string) || "this_year";
  const userId = req.userId;
  const now = new Date();
  let startDate: string, endDate: string;
  if (period === "this_year") { startDate = `${now.getFullYear()}-01-01`; endDate = `${now.getFullYear() + 1}-01-01`; }
  else if (period === "last_year") { startDate = `${now.getFullYear() - 1}-01-01`; endDate = `${now.getFullYear()}-01-01`; }
  else { startDate = "2000-01-01"; endDate = `${now.getFullYear() + 1}-01-01`; }

  const [incomeData, sourcesData] = await Promise.all([
    db.select({ sourceId: incomeTable.sourceId, amount: incomeTable.amount })
      .from(incomeTable)
      .where(and(eq(incomeTable.userId, userId), gte(incomeTable.date, startDate), lt(incomeTable.date, endDate))),
    db.select({ id: sourcesTable.id, name: sourcesTable.name, color: sourcesTable.color })
      .from(sourcesTable)
      .where(eq(sourcesTable.userId, userId)),
  ]);

  const srcMap = new Map(sourcesData.map((s) => [s.id, s]));
  const totals = new Map<number, number>();
  for (const r of incomeData) totals.set(r.sourceId, (totals.get(r.sourceId) || 0) + parseFloat(String(r.amount)));

  const grandTotal = [...totals.values()].reduce((s, v) => s + v, 0);
  const result = [...totals.entries()]
    .map(([sourceId, total]) => {
      const src = srcMap.get(sourceId);
      return { sourceId, sourceName: src?.name ?? "Unknown", color: src?.color ?? "#6366f1", total, percent: grandTotal > 0 ? (total / grandTotal) * 100 : 0 };
    })
    .sort((a, b) => b.total - a.total);
  res.json(result);
});

router.get("/trends", requireAuth, async (req, res) => {
  const period = (req.query.period as string) || "monthly";
  const year = parseInt(String(req.query.year || new Date().getFullYear()));
  const userId = req.userId;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  if (period === "monthly" || period === "daily") {
    const rows = await db.select({ date: incomeTable.date, amount: incomeTable.amount })
      .from(incomeTable)
      .where(and(eq(incomeTable.userId, userId), gte(incomeTable.date, `${year}-01-01`), lt(incomeTable.date, `${year + 1}-01-01`)));
    const byMonth = new Array(12).fill(0);
    for (const r of rows) byMonth[new Date(r.date).getMonth()] += parseFloat(String(r.amount));
    res.json(months.map((label, i) => ({ label, total: byMonth[i] }))); return;
  }

  if (period === "yearly") {
    const rows = await db.select({ date: incomeTable.date, amount: incomeTable.amount })
      .from(incomeTable)
      .where(eq(incomeTable.userId, userId));
    const byYear = new Map<number, number>();
    for (const r of rows) { const yr = new Date(r.date).getFullYear(); byYear.set(yr, (byYear.get(yr) || 0) + parseFloat(String(r.amount))); }
    res.json([...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([yr, total]) => ({ label: String(yr), total }))); return;
  }

  const rows = await db.select({ date: incomeTable.date, amount: incomeTable.amount })
    .from(incomeTable)
    .where(and(eq(incomeTable.userId, userId), gte(incomeTable.date, `${year}-01-01`), lt(incomeTable.date, `${year + 1}-01-01`)));
  const byWeek = new Map<number, number>();
  for (const r of rows) {
    const d = new Date(r.date);
    const week = Math.ceil(((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000 + new Date(d.getFullYear(), 0, 1).getDay() + 1) / 7);
    byWeek.set(week, (byWeek.get(week) || 0) + parseFloat(String(r.amount)));
  }
  res.json([...byWeek.entries()].sort((a, b) => a[0] - b[0]).map(([w, total]) => ({ label: `W${w}`, total })));
});

export default router;
