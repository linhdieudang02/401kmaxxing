import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  clientsTable,
  etfsTable,
  holdingsTable,
  clientAllowedEtfsTable,
  optimizationRunsTable,
  optimizedWeightsTable,
  rebalanceSignalsTable,
  rebalanceTradesTable,
  performanceSnapshotsTable,
  reportsTable,
  marketRegimesTable,
} from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { sendRebalanceAlert } from "../lib/email";
import {
  CreateClientBody,
  UpdateClientBody,
  UpsertClientHoldingsBody,
} from "@workspace/api-zod";
import { z } from "zod";
import { requireAuth, requireAdmin, requireClientAccess } from "../middlewares/authMiddleware";

const UpdateClientAllowedEtfsBody = z.array(z.object({
  etfId: z.number().int(),
  minWeight: z.number().optional(),
  maxWeight: z.number().optional(),
}));

const router: IRouter = Router();

// List all clients (admin only)
router.get("/clients", requireAdmin, async (req, res) => {
  try {
    const clients = await db.select().from(clientsTable).orderBy(clientsTable.fullName);
    res.json(clients.map(formatClient));
  } catch (err) {
    req.log.error({ err }, "Failed to list clients");
    res.status(500).json({ error: "internal_error", message: "Failed to list clients" });
  }
});

// Create client (admin only)
router.post("/clients", requireAdmin, async (req, res) => {
  try {
    const body = CreateClientBody.parse(req.body);
    const [client] = await db.insert(clientsTable).values({
      fullName: body.fullName,
      email: body.email,
      portfolioName: body.portfolioName,
      riskProfile: body.riskProfile,
      riskAversionLambda: body.riskAversionLambda,
      rebalanceThreshold: body.rebalanceThreshold,
      benchmark: body.benchmark,
      reportFrequency: body.reportFrequency,
    }).returning();
    res.status(201).json(formatClient(client));
  } catch (err) {
    req.log.error({ err }, "Failed to create client");
    res.status(400).json({ error: "bad_request", message: "Failed to create client" });
  }
});

// Get client
router.get("/clients/:clientId", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
    if (!client) {
      return res.status(404).json({ error: "not_found", message: "Client not found" });
    }
    res.json(formatClient(client));
  } catch (err) {
    req.log.error({ err }, "Failed to get client");
    res.status(500).json({ error: "internal_error", message: "Failed to get client" });
  }
});

// Update client (admin or own)
router.put("/clients/:clientId", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const body = UpdateClientBody.parse(req.body);
    const updateData: any = {};
    if (body.fullName !== undefined) updateData.fullName = body.fullName;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.portfolioName !== undefined) updateData.portfolioName = body.portfolioName;
    if (body.riskProfile !== undefined) updateData.riskProfile = body.riskProfile;
    if (body.riskAversionLambda !== undefined) updateData.riskAversionLambda = body.riskAversionLambda;
    if (body.rebalanceThreshold !== undefined) updateData.rebalanceThreshold = body.rebalanceThreshold;
    if (body.benchmark !== undefined) updateData.benchmark = body.benchmark;
    if (body.reportFrequency !== undefined) updateData.reportFrequency = body.reportFrequency;
    if (body.activeStatus !== undefined) updateData.activeStatus = body.activeStatus;
    const [client] = await db.update(clientsTable).set(updateData).where(eq(clientsTable.id, clientId)).returning();
    if (!client) {
      return res.status(404).json({ error: "not_found", message: "Client not found" });
    }
    res.json(formatClient(client));
  } catch (err) {
    req.log.error({ err }, "Failed to update client");
    res.status(400).json({ error: "bad_request", message: "Failed to update client" });
  }
});

// Delete client (admin only)
router.delete("/clients/:clientId", requireAdmin, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    await db.delete(clientsTable).where(eq(clientsTable.id, clientId));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete client");
    res.status(500).json({ error: "internal_error", message: "Failed to delete client" });
  }
});

// Client summary
router.get("/clients/:clientId/summary", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
    if (!client) {
      return res.status(404).json({ error: "not_found", message: "Client not found" });
    }

    const [latestOpt] = await db.select().from(optimizationRunsTable)
      .where(eq(optimizationRunsTable.clientId, clientId))
      .orderBy(desc(optimizationRunsTable.runDate)).limit(1);

    let latestOptWithWeights = null;
    if (latestOpt) {
      const weights = await db.select({
        id: optimizedWeightsTable.id,
        etfId: optimizedWeightsTable.etfId,
        ticker: etfsTable.ticker,
        etfName: etfsTable.name,
        targetWeight: optimizedWeightsTable.targetWeight,
      }).from(optimizedWeightsTable)
        .innerJoin(etfsTable, eq(optimizedWeightsTable.etfId, etfsTable.id))
        .where(eq(optimizedWeightsTable.runId, latestOpt.id));
      latestOptWithWeights = formatOptimization(latestOpt, weights);
    }

    const [latestSignal] = await db.select().from(rebalanceSignalsTable)
      .where(eq(rebalanceSignalsTable.clientId, clientId))
      .orderBy(desc(rebalanceSignalsTable.signalDate)).limit(1);

    let latestSignalWithTrades = null;
    if (latestSignal) {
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
        .where(eq(rebalanceTradesTable.signalId, latestSignal.id));
      latestSignalWithTrades = formatSignal(latestSignal, trades);
    }

    const [latestPerf] = await db.select().from(performanceSnapshotsTable)
      .where(eq(performanceSnapshotsTable.clientId, clientId))
      .orderBy(desc(performanceSnapshotsTable.date)).limit(1);

    const holdings = await db.select().from(holdingsTable)
      .where(eq(holdingsTable.clientId, clientId));

    const totalValue = holdings.reduce((sum, h) => sum + h.marketValue, 0);

    res.json({
      client: formatClient(client),
      latestOptimization: latestOptWithWeights,
      latestSignal: latestSignalWithTrades,
      latestPerformance: latestPerf ? formatPerformance(latestPerf) : null,
      holdingsCount: holdings.length,
      totalValue,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get client summary");
    res.status(500).json({ error: "internal_error", message: "Failed to get client summary" });
  }
});

// Holdings
router.get("/clients/:clientId/holdings", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const holdings = await db.select({
      id: holdingsTable.id,
      clientId: holdingsTable.clientId,
      etfId: holdingsTable.etfId,
      ticker: etfsTable.ticker,
      etfName: etfsTable.name,
      shares: holdingsTable.shares,
      marketValue: holdingsTable.marketValue,
      weight: holdingsTable.weight,
      snapshotDate: holdingsTable.snapshotDate,
    }).from(holdingsTable)
      .innerJoin(etfsTable, eq(holdingsTable.etfId, etfsTable.id))
      .where(eq(holdingsTable.clientId, clientId))
      .orderBy(desc(holdingsTable.weight));
    res.json(holdings);
  } catch (err) {
    req.log.error({ err }, "Failed to get holdings");
    res.status(500).json({ error: "internal_error", message: "Failed to get holdings" });
  }
});

router.post("/clients/:clientId/holdings", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const body = UpsertClientHoldingsBody.parse(req.body);
    const today = new Date().toISOString().split("T")[0];

    // Delete existing holdings for today
    await db.delete(holdingsTable).where(
      and(eq(holdingsTable.clientId, clientId), eq(holdingsTable.snapshotDate, today))
    );

    if (body.length > 0) {
      await db.insert(holdingsTable).values(
        body.map(item => ({
          clientId,
          etfId: item.etfId,
          shares: item.shares,
          marketValue: item.marketValue,
          weight: item.weight,
          snapshotDate: today,
        }))
      );
    }

    const updated = await db.select({
      id: holdingsTable.id,
      clientId: holdingsTable.clientId,
      etfId: holdingsTable.etfId,
      ticker: etfsTable.ticker,
      etfName: etfsTable.name,
      shares: holdingsTable.shares,
      marketValue: holdingsTable.marketValue,
      weight: holdingsTable.weight,
      snapshotDate: holdingsTable.snapshotDate,
    }).from(holdingsTable)
      .innerJoin(etfsTable, eq(holdingsTable.etfId, etfsTable.id))
      .where(eq(holdingsTable.clientId, clientId))
      .orderBy(desc(holdingsTable.weight));
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to upsert holdings");
    res.status(400).json({ error: "bad_request", message: "Failed to upsert holdings" });
  }
});

router.delete("/clients/:clientId/holdings/:holdingId", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const holdingId = parseInt(req.params.holdingId);
    const [existing] = await db.select({ id: holdingsTable.id }).from(holdingsTable).where(
      and(eq(holdingsTable.id, holdingId), eq(holdingsTable.clientId, clientId))
    );
    if (!existing) {
      res.status(404).json({ error: "not_found", message: "Holding not found" });
      return;
    }
    await db.delete(holdingsTable).where(
      and(eq(holdingsTable.id, holdingId), eq(holdingsTable.clientId, clientId))
    );
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete holding");
    res.status(500).json({ error: "internal_error", message: "Failed to delete holding" });
  }
});

// Allowed ETFs
router.get("/clients/:clientId/allowed-etfs", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const allowed = await db.select({
      id: clientAllowedEtfsTable.id,
      clientId: clientAllowedEtfsTable.clientId,
      etfId: clientAllowedEtfsTable.etfId,
      ticker: etfsTable.ticker,
      etfName: etfsTable.name,
      minWeight: clientAllowedEtfsTable.minWeight,
      maxWeight: clientAllowedEtfsTable.maxWeight,
      preferredFlag: clientAllowedEtfsTable.preferredFlag,
    }).from(clientAllowedEtfsTable)
      .innerJoin(etfsTable, eq(clientAllowedEtfsTable.etfId, etfsTable.id))
      .where(eq(clientAllowedEtfsTable.clientId, clientId))
      .orderBy(etfsTable.ticker);
    res.json(allowed);
  } catch (err) {
    req.log.error({ err }, "Failed to get allowed ETFs");
    res.status(500).json({ error: "internal_error", message: "Failed to get allowed ETFs" });
  }
});

router.put("/clients/:clientId/allowed-etfs", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const body = UpdateClientAllowedEtfsBody.parse(req.body);

    await db.delete(clientAllowedEtfsTable).where(eq(clientAllowedEtfsTable.clientId, clientId));

    if (body.length > 0) {
      await db.insert(clientAllowedEtfsTable).values(
        body.map(item => ({
          clientId,
          etfId: item.etfId,
          minWeight: item.minWeight,
          maxWeight: item.maxWeight,
          preferredFlag: item.preferredFlag,
        }))
      );
    }

    const allowed = await db.select({
      id: clientAllowedEtfsTable.id,
      clientId: clientAllowedEtfsTable.clientId,
      etfId: clientAllowedEtfsTable.etfId,
      ticker: etfsTable.ticker,
      etfName: etfsTable.name,
      minWeight: clientAllowedEtfsTable.minWeight,
      maxWeight: clientAllowedEtfsTable.maxWeight,
      preferredFlag: clientAllowedEtfsTable.preferredFlag,
    }).from(clientAllowedEtfsTable)
      .innerJoin(etfsTable, eq(clientAllowedEtfsTable.etfId, etfsTable.id))
      .where(eq(clientAllowedEtfsTable.clientId, clientId))
      .orderBy(etfsTable.ticker);
    res.json(allowed);
  } catch (err) {
    req.log.error({ err }, "Failed to update allowed ETFs");
    res.status(400).json({ error: "bad_request", message: "Failed to update allowed ETFs" });
  }
});

// Optimizations
router.get("/clients/:clientId/optimizations", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const runs = await db.select().from(optimizationRunsTable)
      .where(eq(optimizationRunsTable.clientId, clientId))
      .orderBy(desc(optimizationRunsTable.runDate));

    const result = await Promise.all(runs.map(async (run) => {
      const weights = await db.select({
        id: optimizedWeightsTable.id,
        etfId: optimizedWeightsTable.etfId,
        ticker: etfsTable.ticker,
        etfName: etfsTable.name,
        targetWeight: optimizedWeightsTable.targetWeight,
      }).from(optimizedWeightsTable)
        .innerJoin(etfsTable, eq(optimizedWeightsTable.etfId, etfsTable.id))
        .where(eq(optimizedWeightsTable.runId, run.id));
      return formatOptimization(run, weights);
    }));
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get optimizations");
    res.status(500).json({ error: "internal_error", message: "Failed to get optimizations" });
  }
});

router.post("/clients/:clientId/optimizations", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);

    // Fetch client (needed for email notifications)
    const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
    if (!client) { res.status(404).json({ error: "not_found" }); return; }

    // Get the current regime
    const [regime] = await db.select().from(marketRegimesTable)
      .orderBy(desc(marketRegimesTable.date)).limit(1);
    const regimeName = regime?.primaryRegime ?? "neutral";

    // Get allowed ETFs for this client
    const allowedEtfs = await db.select().from(clientAllowedEtfsTable)
      .where(eq(clientAllowedEtfsTable.clientId, clientId));

    // If no allowed ETFs, use all active ETFs
    let targetEtfIds: number[];
    if (allowedEtfs.length === 0) {
      const allEtfs = await db.select({ id: etfsTable.id }).from(etfsTable)
        .where(eq(etfsTable.activeStatus, true)).limit(10);
      targetEtfIds = allEtfs.map(e => e.id);
    } else {
      targetEtfIds = allowedEtfs.map(e => e.etfId);
    }

    // Generate mock optimized weights (equal weight)
    const n = targetEtfIds.length;
    const baseWeight = n > 0 ? 1 / n : 0;

    // Regime-based adjustments (simplified simulation)
    const regimeMultipliers: Record<string, number[]> = {
      bull_market: [1.3, 0.7],
      bear_market: [0.7, 1.3],
      high_inflation: [1.1, 0.9],
      recession: [0.6, 1.4],
      high_rates: [0.9, 1.1],
      rate_cuts: [1.2, 0.8],
      geopolitical_risk: [0.8, 1.2],
      neutral: [1.0, 1.0],
    };

    const mults = regimeMultipliers[regimeName] ?? [1.0, 1.0];
    const expectedReturn = 0.07 * mults[0] + Math.random() * 0.04;
    const expectedVolatility = 0.12 + Math.random() * 0.06;
    const expectedSharpe = (expectedReturn - 0.045) / expectedVolatility;

    const [run] = await db.insert(optimizationRunsTable).values({
      clientId,
      regimeName,
      expectedReturn,
      expectedVolatility,
      expectedSharpe,
      status: "completed",
    }).returning();

    // Insert weights
    if (targetEtfIds.length > 0) {
      await db.insert(optimizedWeightsTable).values(
        targetEtfIds.map((etfId, i) => ({
          runId: run.id,
          etfId,
          targetWeight: Math.max(0, baseWeight + (i % 2 === 0 ? 0.02 : -0.02)),
        }))
      );
    }

    // Generate a rebalance signal
    const holdings = await db.select().from(holdingsTable)
      .where(eq(holdingsTable.clientId, clientId));

    const driftScore = Math.random() * 0.3;
    const signalType = driftScore > 0.2 ? "full_rebalance" :
      driftScore > 0.1 ? "light_rebalance" : "no_action";
    const requiresAction = driftScore > 0.1;

    const summaryMessages: Record<string, string> = {
      no_action: `Portfolio is well-aligned with the optimal ${regimeName} allocation. No rebalancing needed.`,
      light_rebalance: `Minor drift detected under ${regimeName} regime. Light rebalancing recommended to improve Sharpe ratio.`,
      full_rebalance: `Significant deviation from optimal ${regimeName} allocation. Full rebalancing recommended.`,
      defensive_shift: `Market conditions have shifted. Defensive repositioning recommended.`,
    };

    const [signal] = await db.insert(rebalanceSignalsTable).values({
      clientId,
      runId: run.id,
      signalType,
      driftScore,
      requiresAction,
      summaryText: summaryMessages[signalType] ?? summaryMessages.no_action,
    }).returning();

    // Insert trades for each ETF with a position or target
    const weights = await db.select({
      id: optimizedWeightsTable.id,
      etfId: optimizedWeightsTable.etfId,
      ticker: etfsTable.ticker,
      etfName: etfsTable.name,
      targetWeight: optimizedWeightsTable.targetWeight,
    }).from(optimizedWeightsTable)
      .innerJoin(etfsTable, eq(optimizedWeightsTable.etfId, etfsTable.id))
      .where(eq(optimizedWeightsTable.runId, run.id));

    if (weights.length > 0) {
      const holdingMap = new Map(holdings.map(h => [h.etfId, h.weight]));
      await db.insert(rebalanceTradesTable).values(
        weights.map(w => {
          const currentWeight = holdingMap.get(w.etfId) ?? 0;
          const diff = w.targetWeight - currentWeight;
          return {
            signalId: signal.id,
            etfId: w.etfId,
            currentWeight,
            targetWeight: w.targetWeight,
            weightDiff: diff,
            actionType: diff > 0.01 ? "buy" : diff < -0.01 ? "sell" : "hold",
          };
        })
      );
    }

    // Send email alert if client has notifications enabled
    if (client.emailNotifications) {
      sendRebalanceAlert(
        { email: client.email, fullName: client.fullName, portfolioName: client.portfolioName },
        { signalType: signal.signalType, summaryText: signal.summaryText, driftScore: signal.driftScore }
      ).catch((err) => req.log.warn({ err }, "Failed to send rebalance alert"));
    }

    // Fetch final result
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

    res.status(201).json(formatOptimization(run, weights));
  } catch (err) {
    req.log.error({ err }, "Failed to run optimization");
    res.status(500).json({ error: "internal_error", message: "Failed to run optimization" });
  }
});

// Signals
router.get("/clients/:clientId/signals", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const signals = await db.select().from(rebalanceSignalsTable)
      .where(eq(rebalanceSignalsTable.clientId, clientId))
      .orderBy(desc(rebalanceSignalsTable.signalDate));

    const result = await Promise.all(signals.map(async (signal) => {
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
      return formatSignal(signal, trades);
    }));
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get signals");
    res.status(500).json({ error: "internal_error", message: "Failed to get signals" });
  }
});

// Performance
router.get("/clients/:clientId/performance", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const snapshots = await db.select().from(performanceSnapshotsTable)
      .where(eq(performanceSnapshotsTable.clientId, clientId))
      .orderBy(performanceSnapshotsTable.date);
    res.json(snapshots.map(formatPerformance));
  } catch (err) {
    req.log.error({ err }, "Failed to get performance");
    res.status(500).json({ error: "internal_error", message: "Failed to get performance" });
  }
});

// Reports
router.get("/clients/:clientId/reports", requireAuth, requireClientAccess, async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const reports = await db.select().from(reportsTable)
      .where(eq(reportsTable.clientId, clientId))
      .orderBy(desc(reportsTable.generatedAt));
    res.json(reports.map(r => ({
      id: r.id,
      clientId: r.clientId,
      reportType: r.reportType,
      periodStart: r.periodStart,
      periodEnd: r.periodEnd,
      generatedAt: r.generatedAt,
      emailStatus: r.emailStatus,
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to get reports");
    res.status(500).json({ error: "internal_error", message: "Failed to get reports" });
  }
});

function formatClient(c: any) {
  return {
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    portfolioName: c.portfolioName,
    riskProfile: c.riskProfile,
    riskAversionLambda: c.riskAversionLambda,
    rebalanceThreshold: c.rebalanceThreshold,
    benchmark: c.benchmark,
    reportFrequency: c.reportFrequency,
    activeStatus: c.activeStatus,
    createdAt: c.createdAt,
  };
}

function formatOptimization(run: any, weights: any[]) {
  return {
    id: run.id,
    clientId: run.clientId,
    runDate: run.runDate,
    regimeName: run.regimeName,
    expectedReturn: run.expectedReturn,
    expectedVolatility: run.expectedVolatility,
    expectedSharpe: run.expectedSharpe,
    status: run.status,
    weights,
  };
}

function formatSignal(signal: any, trades: any[]) {
  return {
    id: signal.id,
    clientId: signal.clientId,
    runId: signal.runId,
    signalDate: signal.signalDate,
    signalType: signal.signalType,
    driftScore: signal.driftScore,
    requiresAction: signal.requiresAction,
    summaryText: signal.summaryText,
    trades,
  };
}

function formatPerformance(p: any) {
  return {
    id: p.id,
    clientId: p.clientId,
    date: p.date,
    portfolioValue: p.portfolioValue,
    dailyReturn: p.dailyReturn,
    cumulativeReturn: p.cumulativeReturn,
    volatilityRolling: p.volatilityRolling,
    drawdown: p.drawdown,
    benchmarkReturn: p.benchmarkReturn,
  };
}

export default router;
