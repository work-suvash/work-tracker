import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db } from "../lib/db";
import { sourcesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const rows = await db
    .select()
    .from(sourcesTable)
    .where(eq(sourcesTable.userId, req.userId));
  res.json(rows);
});

router.post("/", requireAuth, async (req, res) => {
  const { name, color, icon } = req.body;
  const [row] = await db
    .insert(sourcesTable)
    .values({ userId: req.userId, name, color: color || "#6366f1", icon: icon || "briefcase" })
    .returning();
  res.status(201).json(row);
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, color, icon } = req.body;
  const update: Record<string, unknown> = {};
  if (name !== undefined) update.name = name;
  if (color !== undefined) update.color = color;
  if (icon !== undefined) update.icon = icon;

  const [row] = await db
    .update(sourcesTable)
    .set(update)
    .where(and(eq(sourcesTable.id, id), eq(sourcesTable.userId, req.userId)))
    .returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  await db
    .delete(sourcesTable)
    .where(and(eq(sourcesTable.id, id), eq(sourcesTable.userId, req.userId)));
  res.status(204).send();
});

export default router;
