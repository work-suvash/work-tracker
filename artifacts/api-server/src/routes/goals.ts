import { Router } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { goalsTable, incomeTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

async function computeCurrentAmount(goalPeriod: string, userId: string): Promise<number> {
  const now = new Date();
  let startDate: string;
  if (goalPeriod === "monthly") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  } else {
    startDate = new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0];
  }
  const endDate = now.toISOString().split("T")[0];
  const [{ total }] = await db
    .select({ total: sql<string>`coalesce(sum(amount::numeric), 0)` })
    .from(incomeTable)
    .where(and(eq(incomeTable.userId, userId), gte(incomeTable.date, startDate), lte(incomeTable.date, endDate)));
  return parseFloat(total);
}

router.get("/", requireAuth, async (req, res) => {
  const goals = await db.select().from(goalsTable).where(eq(goalsTable.userId, req.userId));
  const result = await Promise.all(
    goals.map(async (g) => {
      const currentAmount = await computeCurrentAmount(g.period, req.userId);
      const targetAmount = parseFloat(String(g.targetAmount));
      return { ...g, currentAmount, progressPercent: targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0 };
    }),
  );
  res.json(result);
});

router.post("/", requireAuth, async (req, res) => {
  const { title, targetAmount, period, deadline } = req.body;
  const [goal] = await db
    .insert(goalsTable)
    .values({ userId: req.userId, title, targetAmount: String(parseFloat(targetAmount)), period: period || "yearly", deadline: deadline || null })
    .returning();
  const currentAmount = await computeCurrentAmount(goal.period, req.userId);
  const target = parseFloat(String(goal.targetAmount));
  res.status(201).json({ ...goal, currentAmount, progressPercent: target > 0 ? Math.min(100, (currentAmount / target) * 100) : 0 });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { title, targetAmount, period, deadline } = req.body;
  const update: Record<string, unknown> = {};
  if (title !== undefined) update.title = title;
  if (targetAmount !== undefined) update.targetAmount = String(parseFloat(targetAmount));
  if (period !== undefined) update.period = period;
  if (deadline !== undefined) update.deadline = deadline;

  const [row] = await db
    .update(goalsTable)
    .set(update)
    .where(and(eq(goalsTable.id, id), eq(goalsTable.userId, req.userId)))
    .returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const currentAmount = await computeCurrentAmount(row.period, req.userId);
  const target = parseFloat(String(row.targetAmount));
  res.json({ ...row, currentAmount, progressPercent: target > 0 ? Math.min(100, (currentAmount / target) * 100) : 0 });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(goalsTable).where(and(eq(goalsTable.id, id), eq(goalsTable.userId, req.userId)));
  res.status(204).send();
});

export default router;
