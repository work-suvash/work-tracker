import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db } from "../lib/db";
import { recurringIncomeTable, sourcesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

function nextDateForDay(dayOfMonth: number): string {
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), dayOfMonth);
  if (candidate <= now) candidate.setMonth(candidate.getMonth() + 1);
  return candidate.toISOString().split("T")[0];
}

router.get("/", requireAuth, async (req, res) => {
  const [rows, sources] = await Promise.all([
    db.select().from(recurringIncomeTable).where(eq(recurringIncomeTable.userId, req.userId)),
    db.select({ id: sourcesTable.id, name: sourcesTable.name, color: sourcesTable.color }).from(sourcesTable).where(eq(sourcesTable.userId, req.userId)),
  ]);
  const srcMap = new Map(sources.map((s) => [s.id, s]));
  const result = rows.map((r) => {
    const src = srcMap.get(r.sourceId);
    return { ...r, sourceName: src?.name ?? null, sourceColor: src?.color ?? null, nextDate: r.isActive ? nextDateForDay(r.dayOfMonth) : null };
  });
  res.json(result);
});

router.post("/", requireAuth, async (req, res) => {
  const { sourceId, amount, dayOfMonth, description, isActive } = req.body;
  const [row] = await db
    .insert(recurringIncomeTable)
    .values({
      userId: req.userId,
      sourceId: parseInt(sourceId),
      amount: String(parseFloat(amount)),
      dayOfMonth: dayOfMonth || 1,
      description,
      isActive: isActive !== undefined ? isActive : true,
    })
    .returning();
  const [src] = await db
    .select({ name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, row.sourceId));
  res.status(201).json({ ...row, sourceName: src?.name ?? null, sourceColor: src?.color ?? null, nextDate: row.isActive ? nextDateForDay(row.dayOfMonth) : null });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { sourceId, amount, dayOfMonth, description, isActive } = req.body;
  const update: Record<string, unknown> = {};
  if (sourceId !== undefined) update.sourceId = parseInt(sourceId);
  if (amount !== undefined) update.amount = String(parseFloat(amount));
  if (dayOfMonth !== undefined) update.dayOfMonth = dayOfMonth;
  if (description !== undefined) update.description = description;
  if (isActive !== undefined) update.isActive = isActive;

  const [row] = await db
    .update(recurringIncomeTable)
    .set(update)
    .where(and(eq(recurringIncomeTable.id, id), eq(recurringIncomeTable.userId, req.userId)))
    .returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const [src] = await db
    .select({ name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, row.sourceId));
  res.json({ ...row, sourceName: src?.name ?? null, sourceColor: src?.color ?? null, nextDate: row.isActive ? nextDateForDay(row.dayOfMonth) : null });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(recurringIncomeTable).where(and(eq(recurringIncomeTable.id, id), eq(recurringIncomeTable.userId, req.userId)));
  res.status(204).send();
});

export default router;
