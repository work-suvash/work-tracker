import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { profilesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

async function getOrCreateProfile(userId: string) {
  const [existing] = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));
  if (existing) return existing;
  const [created] = await db
    .insert(profilesTable)
    .values({ userId, displayName: "", email: "", currency: "USD", theme: "system" })
    .returning();
  return created;
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.userId);
    res.json(profile);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/", requireAuth, async (req, res) => {
  try {
    await getOrCreateProfile(req.userId);
    const { displayName, email, avatarUrl, currency, theme } = req.body;
    const update: Record<string, unknown> = {};
    if (displayName !== undefined) update.displayName = displayName;
    if (email !== undefined) update.email = email;
    if (avatarUrl !== undefined) update.avatarUrl = avatarUrl;
    if (currency !== undefined) update.currency = currency;
    if (theme !== undefined) update.theme = theme;

    const [row] = await db
      .update(profilesTable)
      .set(update)
      .where(eq(profilesTable.userId, req.userId))
      .returning();
    res.json(row);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
