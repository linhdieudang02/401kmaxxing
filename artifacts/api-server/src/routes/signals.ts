import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  rebalanceSignalsTable,
  rebalanceTradesTable,
  clientsTable,
  etfsTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/signals/pending", async (req, res) => {
  try {
    const allSignals = await db.select().from(rebalanceSignalsTable)
      .orderBy(desc(rebalanceSignalsTable.signalDate));

    // Get latest signal per client
    const latestSignalPerClient = new Map<number, typeof allSignals[0]>();
    for (const signal of allSignals) {
      if (!latestSignalPerClient.has(signal.clientId)) {
        latestSignalPerClient.set(signal.clientId, signal);
      }
    }

    const pendingSignals = [...latestSignalPerClient.values()].filter(s => s.requiresAction);

    const result = await Promise.all(pendingSignals.map(async (signal) => {
      const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, signal.clientId));

      const trades = await db.select({
        id: rebalanceTradesTable.id,
        etfId: rebalanceTradesTable.etfId,
        ticker: etfsTable.ticker,
        etfName: etfsTable.name,
        currentWeight: rebalanceTradesTable.currentWeight,
        targetWeight: rebalanceTradesTable.targetWeight,
        weightDiff: rebalanceTradesTable.weightDiff,
        actionType: rebalanceTradesTable.actionType,
      }).from(rebalanceTradesTable)
        .innerJoin(etfsTable, eq(rebalanceTradesTable.etfId, etfsTable.id))
        .where(eq(rebalanceTradesTable.signalId, signal.id));

      return {
        signal: {
          id: signal.id,
          clientId: signal.clientId,
          runId: signal.runId,
          signalDate: signal.signalDate,
          signalType: signal.signalType,
          driftScore: signal.driftScore,
          requiresAction: signal.requiresAction,
          summaryText: signal.summaryText,
          trades,
        },
        clientName: client?.fullName ?? "Unknown",
        portfolioName: client?.portfolioName ?? "Unknown",
      };
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get pending signals");
    res.status(500).json({ error: "internal_error", message: "Failed to get pending signals" });
  }
});

export default router;
