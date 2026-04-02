import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { marketRegimesTable } from "@workspace/db/schema";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/regimes", async (req, res) => {
  try {
    const regimes = await db.select().from(marketRegimesTable).orderBy(desc(marketRegimesTable.date));
    res.json(regimes.map(formatRegime));
  } catch (err) {
    req.log.error({ err }, "Failed to list regimes");
    res.status(500).json({ error: "internal_error", message: "Failed to list regimes" });
  }
});

router.get("/regimes/current", async (req, res) => {
  try {
    const [regime] = await db.select().from(marketRegimesTable).orderBy(desc(marketRegimesTable.date)).limit(1);
    if (!regime) {
      return res.status(404).json({ error: "not_found", message: "No regime data found" });
    }
    res.json(formatRegime(regime));
  } catch (err) {
    req.log.error({ err }, "Failed to get latest regime");
    res.status(500).json({ error: "internal_error", message: "Failed to get latest regime" });
  }
});

function formatRegime(r: any) {
  return {
    id: r.id,
    date: r.date,
    primaryRegime: r.primaryRegime,
    secondaryRegime: r.secondaryRegime,
    confidenceScore: r.confidenceScore,
    explanation: r.explanation,
  };
}

export default router;
