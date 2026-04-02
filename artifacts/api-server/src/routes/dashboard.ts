import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  clientsTable,
  holdingsTable,
  rebalanceSignalsTable,
  marketRegimesTable,
  optimizationRunsTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res) => {
  try {
    const clients = await db.select().from(clientsTable);
    const totalClients = clients.length;

    // Total portfolio value from latest holdings
    const holdings = await db.select().from(holdingsTable);
    const totalPortfolioValue = holdings.reduce((sum, h) => sum + h.marketValue, 0);

    // Clients needing rebalance (latest signal requires action)
    const allSignals = await db.select().from(rebalanceSignalsTable)
      .orderBy(desc(rebalanceSignalsTable.signalDate));

    const latestSignalPerClient = new Map<number, typeof allSignals[0]>();
    for (const signal of allSignals) {
      if (!latestSignalPerClient.has(signal.clientId)) {
        latestSignalPerClient.set(signal.clientId, signal);
      }
    }
    const clientsNeedingRebalance = [...latestSignalPerClient.values()]
      .filter(s => s.requiresAction).length;

    // Current regime
    const [regime] = await db.select().from(marketRegimesTable)
      .orderBy(desc(marketRegimesTable.date)).limit(1);

    // Average Sharpe from latest optimization per client
    const allOpts = await db.select().from(optimizationRunsTable)
      .orderBy(desc(optimizationRunsTable.runDate));
    const latestOptPerClient = new Map<number, typeof allOpts[0]>();
    for (const opt of allOpts) {
      if (!latestOptPerClient.has(opt.clientId)) {
        latestOptPerClient.set(opt.clientId, opt);
      }
    }
    const sharpeValues = [...latestOptPerClient.values()].map(o => o.expectedSharpe);
    const avgSharpe = sharpeValues.length > 0
      ? sharpeValues.reduce((a, b) => a + b, 0) / sharpeValues.length
      : 0;

    const pendingSignals = [...latestSignalPerClient.values()].filter(s => s.requiresAction).length;

    // Clients by risk profile
    const riskProfileCounts = new Map<string, number>();
    for (const client of clients) {
      riskProfileCounts.set(
        client.riskProfile,
        (riskProfileCounts.get(client.riskProfile) ?? 0) + 1
      );
    }

    res.json({
      totalClients,
      totalPortfolioValue,
      clientsNeedingRebalance,
      currentRegime: regime?.primaryRegime ?? "neutral",
      regimeConfidence: regime?.confidenceScore ?? 0.5,
      avgSharpe,
      pendingSignals,
      clientsByRiskProfile: [...riskProfileCounts.entries()].map(([riskProfile, count]) => ({
        riskProfile,
        count,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "internal_error", message: "Failed to get dashboard summary" });
  }
});

router.get("/dashboard/regime", async (req, res) => {
  try {
    const [regime] = await db.select().from(marketRegimesTable)
      .orderBy(desc(marketRegimesTable.date)).limit(1);
    if (!regime) {
      return res.status(404).json({ error: "not_found", message: "No regime data found" });
    }
    res.json({
      id: regime.id,
      date: regime.date,
      primaryRegime: regime.primaryRegime,
      secondaryRegime: regime.secondaryRegime,
      confidenceScore: regime.confidenceScore,
      explanation: regime.explanation,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get current regime");
    res.status(500).json({ error: "internal_error", message: "Failed to get current regime" });
  }
});

export default router;
