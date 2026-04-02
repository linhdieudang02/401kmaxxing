import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { etfsTable, insertEtfSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { CreateEtfBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/etfs", async (req, res) => {
  try {
    const etfs = await db.select().from(etfsTable).orderBy(etfsTable.ticker);
    res.json(etfs.map(formatEtf));
  } catch (err) {
    req.log.error({ err }, "Failed to list ETFs");
    res.status(500).json({ error: "internal_error", message: "Failed to list ETFs" });
  }
});

router.post("/etfs", async (req, res) => {
  try {
    const body = CreateEtfBody.parse(req.body);
    const [etf] = await db.insert(etfsTable).values({
      ticker: body.ticker,
      name: body.name,
      assetClass: body.assetClass,
      subAssetClass: body.subAssetClass,
      expenseRatio: body.expenseRatio,
      region: body.region,
      style: body.style,
      durationBucket: body.durationBucket,
      inflationSensitiveFlag: body.inflationSensitiveFlag,
      defensiveFlag: body.defensiveFlag,
    }).returning();
    res.status(201).json(formatEtf(etf));
  } catch (err) {
    req.log.error({ err }, "Failed to create ETF");
    res.status(400).json({ error: "bad_request", message: "Failed to create ETF" });
  }
});

router.get("/etfs/:etfId", async (req, res) => {
  try {
    const etfId = parseInt(req.params.etfId);
    const [etf] = await db.select().from(etfsTable).where(eq(etfsTable.id, etfId));
    if (!etf) {
      return res.status(404).json({ error: "not_found", message: "ETF not found" });
    }
    res.json(formatEtf(etf));
  } catch (err) {
    req.log.error({ err }, "Failed to get ETF");
    res.status(500).json({ error: "internal_error", message: "Failed to get ETF" });
  }
});

function formatEtf(etf: any) {
  return {
    id: etf.id,
    ticker: etf.ticker,
    name: etf.name,
    assetClass: etf.assetClass,
    subAssetClass: etf.subAssetClass,
    expenseRatio: etf.expenseRatio,
    region: etf.region,
    style: etf.style,
    durationBucket: etf.durationBucket,
    inflationSensitiveFlag: etf.inflationSensitiveFlag,
    defensiveFlag: etf.defensiveFlag,
    activeStatus: etf.activeStatus,
  };
}

export default router;
