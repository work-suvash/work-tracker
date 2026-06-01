import { Router } from "express";
import { eq, and, gte, lte, ilike, desc, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { incomeTable, sourcesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

async function getSourcesMap(userId: string): Promise<Map<number, { name: string; color: string }>> {
  const rows = await db
    .select({ id: sourcesTable.id, name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.userId, userId));
  const map = new Map<number, { name: string; color: string }>();
  for (const s of rows) map.set(s.id, { name: s.name, color: s.color });
  return map;
}

router.get("/", requireAuth, async (req, res) => {
  const page = parseInt(String(req.query.page || "1"));
  const limit = parseInt(String(req.query.limit || "20"));
  const sourceId = req.query.sourceId ? parseInt(String(req.query.sourceId)) : null;
  const startDate = req.query.startDate as string | undefined;
  const endDate = req.query.endDate as string | undefined;
  const search = req.query.search as string | undefined;
  const offset = (page - 1) * limit;

  const conditions = [eq(incomeTable.userId, req.userId)];
  if (sourceId) conditions.push(eq(incomeTable.sourceId, sourceId));
  if (startDate) conditions.push(gte(incomeTable.date, startDate));
  if (endDate) conditions.push(lte(incomeTable.date, endDate));
  if (search) conditions.push(ilike(incomeTable.description, `%${search}%`));

  const where = and(...conditions);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(incomeTable)
    .where(where);

  const rows = await db
    .select()
    .from(incomeTable)
    .where(where)
    .orderBy(desc(incomeTable.date), desc(incomeTable.createdAt))
    .limit(limit)
    .offset(offset);

  const sourcesMap = await getSourcesMap(req.userId);
  const data = rows.map((r) => ({
    ...r,
    sourceName: sourcesMap.get(r.sourceId)?.name ?? null,
    sourceColor: sourcesMap.get(r.sourceId)?.color ?? null,
  }));

  res.json({ data, total: count, page, limit });
});

router.post("/", requireAuth, async (req, res) => {
  const { sourceId, amount, date, description, notes, isRecurring } = req.body;
  const [entry] = await db
    .insert(incomeTable)
    .values({
      userId: req.userId,
      sourceId: parseInt(sourceId),
      amount: String(parseFloat(amount)),
      date,
      description,
      notes: notes || null,
      isRecurring: isRecurring || false,
    })
    .returning();
  const [src] = await db
    .select({ name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, entry.sourceId));
  res.status(201).json({ ...entry, sourceName: src?.name ?? null, sourceColor: src?.color ?? null });
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db
    .select()
    .from(incomeTable)
    .where(and(eq(incomeTable.id, id), eq(incomeTable.userId, req.userId)));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const [src] = await db
    .select({ name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, row.sourceId));
  res.json({ ...row, sourceName: src?.name ?? null, sourceColor: src?.color ?? null });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { sourceId, amount, date, description, notes } = req.body;
  const update: Record<string, unknown> = {};
  if (sourceId !== undefined) update.sourceId = parseInt(sourceId);
  if (amount !== undefined) update.amount = String(parseFloat(amount));
  if (date !== undefined) update.date = date;
  if (description !== undefined) update.description = description;
  if (notes !== undefined) update.notes = notes;

  const [row] = await db
    .update(incomeTable)
    .set(update)
    .where(and(eq(incomeTable.id, id), eq(incomeTable.userId, req.userId)))
    .returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  const [src] = await db
    .select({ name: sourcesTable.name, color: sourcesTable.color })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, row.sourceId));
  res.json({ ...row, sourceName: src?.name ?? null, sourceColor: src?.color ?? null });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db
    .delete(incomeTable)
    .where(and(eq(incomeTable.id, id), eq(incomeTable.userId, req.userId)));
  res.status(204).send();
});

export default router;
