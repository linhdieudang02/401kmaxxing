import { db } from "@workspace/db";
import {
  etfsTable,
  clientsTable,
  holdingsTable,
  clientAllowedEtfsTable,
  marketRegimesTable,
  optimizationRunsTable,
  optimizedWeightsTable,
  rebalanceSignalsTable,
  rebalanceTradesTable,
  performanceSnapshotsTable,
  reportsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding 401k-Maxxing database...");

  // Clear existing data
  await db.delete(rebalanceTradesTable);
  await db.delete(rebalanceSignalsTable);
  await db.delete(optimizedWeightsTable);
  await db.delete(optimizationRunsTable);
  await db.delete(performanceSnapshotsTable);
  await db.delete(reportsTable);
  await db.delete(holdingsTable);
  await db.delete(clientAllowedEtfsTable);
  await db.delete(marketRegimesTable);
  await db.delete(clientsTable);
  await db.delete(etfsTable);

  // ETF Universe
  const etfData = [
    { ticker: "SPY", name: "SPDR S&P 500 ETF Trust", assetClass: "Equity", subAssetClass: "US Large Cap", expenseRatio: 0.0009, region: "US", style: "Blend", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "QQQ", name: "Invesco QQQ Trust", assetClass: "Equity", subAssetClass: "US Tech", expenseRatio: 0.002, region: "US", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "VTV", name: "Vanguard Value ETF", assetClass: "Equity", subAssetClass: "US Value", expenseRatio: 0.0004, region: "US", style: "Value", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWM", name: "iShares Russell 2000 ETF", assetClass: "Equity", subAssetClass: "US Small Cap", expenseRatio: 0.0019, region: "US", style: "Blend", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EFA", name: "iShares MSCI EAFE ETF", assetClass: "Equity", subAssetClass: "International Developed", expenseRatio: 0.0032, region: "Intl", style: "Blend", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EEM", name: "iShares MSCI Emerging Markets ETF", assetClass: "Equity", subAssetClass: "Emerging Markets", expenseRatio: 0.0069, region: "EM", style: "Blend", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AGG", name: "iShares Core US Aggregate Bond ETF", assetClass: "Fixed Income", subAssetClass: "Core Bonds", expenseRatio: 0.0003, region: "US", durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TLT", name: "iShares 20+ Year Treasury Bond ETF", assetClass: "Fixed Income", subAssetClass: "Long Duration", expenseRatio: 0.0015, region: "US", durationBucket: "Long", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TIPS", name: "iShares TIPS Bond ETF", assetClass: "Fixed Income", subAssetClass: "Inflation-Protected", expenseRatio: 0.0019, region: "US", durationBucket: "Intermediate", inflationSensitiveFlag: true, defensiveFlag: true },
    { ticker: "GLD", name: "SPDR Gold Trust", assetClass: "Commodity", subAssetClass: "Gold", expenseRatio: 0.004, region: "Global", inflationSensitiveFlag: true, defensiveFlag: true },
    { ticker: "VNQ", name: "Vanguard Real Estate ETF", assetClass: "Real Estate", subAssetClass: "REITs", expenseRatio: 0.0012, region: "US", inflationSensitiveFlag: true, defensiveFlag: false },
    { ticker: "XLE", name: "Energy Select Sector SPDR Fund", assetClass: "Equity", subAssetClass: "Energy Sector", expenseRatio: 0.0009, region: "US", inflationSensitiveFlag: true, defensiveFlag: false },
    { ticker: "SHY", name: "iShares 1-3 Year Treasury Bond ETF", assetClass: "Fixed Income", subAssetClass: "Short Duration", expenseRatio: 0.0015, region: "US", durationBucket: "Short", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BND", name: "Vanguard Total Bond Market ETF", assetClass: "Fixed Income", subAssetClass: "Broad Market", expenseRatio: 0.0003, region: "US", durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
  ];

  const insertedEtfs = await db.insert(etfsTable).values(etfData).returning();
  console.log(`Inserted ${insertedEtfs.length} ETFs`);

  const etfByTicker = new Map(insertedEtfs.map(e => [e.ticker, e]));

  // Clients
  const clientData = [
    {
      fullName: "Linh Nguyen",
      email: "linh.nguyen@example.com",
      portfolioName: "Aggressive Growth",
      riskProfile: "very_aggressive" as const,
      riskAversionLambda: 1.5,
      rebalanceThreshold: 0.08,
      benchmark: "S&P 500",
      reportFrequency: "weekly" as const,
    },
    {
      fullName: "Robert Chen",
      email: "robert.chen@example.com",
      portfolioName: "Balanced Retirement",
      riskProfile: "moderate" as const,
      riskAversionLambda: 3.0,
      rebalanceThreshold: 0.05,
      benchmark: "60/40 Blend",
      reportFrequency: "monthly" as const,
    },
    {
      fullName: "Margaret Thompson",
      email: "margaret.t@example.com",
      portfolioName: "Conservative Income",
      riskProfile: "conservative" as const,
      riskAversionLambda: 6.0,
      rebalanceThreshold: 0.03,
      benchmark: "Target Date 2025",
      reportFrequency: "quarterly" as const,
    },
    {
      fullName: "David Kim",
      email: "david.kim@example.com",
      portfolioName: "Growth + Inflation Hedge",
      riskProfile: "aggressive" as const,
      riskAversionLambda: 2.5,
      rebalanceThreshold: 0.07,
      benchmark: "Custom Mix",
      reportFrequency: "monthly" as const,
    },
    {
      fullName: "Backtest Demo Portfolio",
      email: "backtest.demo@example.com",
      portfolioName: "All-Weather Regime-Aware",
      riskProfile: "moderate" as const,
      riskAversionLambda: 3.0,
      rebalanceThreshold: 0.05,
      benchmark: "S&P 500",
      reportFrequency: "monthly" as const,
    },
  ];

  const insertedClients = await db.insert(clientsTable).values(clientData).returning();
  console.log(`Inserted ${insertedClients.length} clients`);

  // Market regimes (historical + current)
  const today = new Date();
  const regimeHistory = [
    { daysAgo: 90, regime: "bull_market", confidence: 0.82, secondary: "low_rates", explanation: "Strong equity momentum with Fed accommodation. Growth-oriented positioning recommended. Tech and small-cap driving outperformance." },
    { daysAgo: 60, regime: "high_rates", confidence: 0.78, secondary: "bull_market", explanation: "Fed tightening cycle in progress. Rate-sensitive sectors underperforming. Duration risk elevated in fixed income." },
    { daysAgo: 30, regime: "high_inflation", confidence: 0.85, secondary: "high_rates", explanation: "CPI running above 5%. Real assets and commodities outperforming. TIPS and gold offering meaningful protection." },
    { daysAgo: 7, regime: "geopolitical_risk", confidence: 0.71, secondary: "high_inflation", explanation: "Elevated geopolitical uncertainty driving defensive rotation. Oil prices elevated. Flight to quality in Treasuries." },
    { daysAgo: 0, regime: "rate_cuts", confidence: 0.88, secondary: "bull_market", explanation: "Fed pivoting toward rate cuts as inflation moderates. Duration extension attractive. Equity risk appetite returning with growth tilt." },
  ];

  const insertedRegimes = await db.insert(marketRegimesTable).values(
    regimeHistory.map(r => {
      const date = new Date(today);
      date.setDate(date.getDate() - r.daysAgo);
      return {
        date: date.toISOString().split("T")[0],
        primaryRegime: r.regime,
        secondaryRegime: r.secondary,
        confidenceScore: r.confidence,
        explanation: r.explanation,
      };
    })
  ).returning();
  console.log(`Inserted ${insertedRegimes.length} regime records`);

  const currentRegime = insertedRegimes[insertedRegimes.length - 1];

  // Helper: seed holdings, optimizations, signals, performance for each client
  const clientConfigs = [
    {
      client: insertedClients[0], // Linh - Aggressive
      holdings: [
        { ticker: "QQQ", shares: 120, value: 52800, weight: 0.35 },
        { ticker: "SPY", shares: 85, value: 42500, weight: 0.28 },
        { ticker: "IWM", shares: 200, value: 30000, weight: 0.20 },
        { ticker: "EEM", shares: 300, value: 15000, weight: 0.10 },
        { ticker: "GLD", shares: 50, value: 10700, weight: 0.07 },
      ],
      allowedTickers: ["QQQ", "SPY", "IWM", "EEM", "EFA", "GLD", "VNQ", "XLE"],
      signalType: "light_rebalance" as const,
    },
    {
      client: insertedClients[1], // Robert - Moderate
      holdings: [
        { ticker: "SPY", shares: 150, value: 75000, weight: 0.40 },
        { ticker: "AGG", shares: 400, value: 42000, weight: 0.22 },
        { ticker: "EFA", shares: 250, value: 27500, weight: 0.15 },
        { ticker: "BND", shares: 300, value: 27000, weight: 0.14 },
        { ticker: "GLD", shares: 80, value: 17150, weight: 0.09 },
      ],
      allowedTickers: ["SPY", "VTV", "EFA", "AGG", "BND", "TLT", "GLD", "TIPS"],
      signalType: "full_rebalance" as const,
    },
    {
      client: insertedClients[2], // Margaret - Conservative
      holdings: [
        { ticker: "AGG", shares: 600, value: 63000, weight: 0.42 },
        { ticker: "BND", shares: 500, value: 45000, weight: 0.30 },
        { ticker: "TIPS", shares: 300, value: 28500, weight: 0.19 },
        { ticker: "SHY", shares: 150, value: 13500, weight: 0.09 },
      ],
      allowedTickers: ["AGG", "BND", "TIPS", "TLT", "SHY", "GLD", "SPY"],
      signalType: "no_action" as const,
    },
    {
      client: insertedClients[3], // David - Aggressive + Inflation Hedge
      holdings: [
        { ticker: "SPY", shares: 100, value: 50000, weight: 0.25 },
        { ticker: "XLE", shares: 400, value: 40000, weight: 0.20 },
        { ticker: "GLD", shares: 100, value: 21400, weight: 0.11 },
        { ticker: "TIPS", shares: 200, value: 19000, weight: 0.10 },
        { ticker: "VNQ", shares: 350, value: 35000, weight: 0.17 },
        { ticker: "QQQ", shares: 50, value: 22000, weight: 0.11 },
        { ticker: "EEM", shares: 200, value: 10000, weight: 0.05 },
      ],
      allowedTickers: ["SPY", "QQQ", "XLE", "GLD", "TIPS", "VNQ", "EEM", "EFA"],
      signalType: "defensive_shift" as const,
    },
    {
      client: insertedClients[4], // Backtest Demo - All-Weather Moderate
      holdings: [
        { ticker: "SPY",  shares: 150, value: 75000,  weight: 0.30 },
        { ticker: "AGG",  shares: 600, value: 63000,  weight: 0.25 },
        { ticker: "GLD",  shares: 100, value: 21400,  weight: 0.09 },
        { ticker: "TIPS", shares: 250, value: 23750,  weight: 0.10 },
        { ticker: "EFA",  shares: 200, value: 22000,  weight: 0.09 },
        { ticker: "TLT",  shares: 120, value: 16800,  weight: 0.07 },
        { ticker: "XLE",  shares: 100, value: 10000,  weight: 0.04 },
        { ticker: "VNQ",  shares: 100, value: 10000,  weight: 0.04 },
        { ticker: "EEM",  shares: 120, value: 6000,   weight: 0.02 },
      ],
      allowedTickers: ["SPY", "QQQ", "VTV", "IWM", "EFA", "EEM", "AGG", "TLT", "TIPS", "SHY", "BND", "GLD", "VNQ", "XLE"],
      signalType: "light_rebalance" as const,
    },
  ];

  for (const config of clientConfigs) {
    const clientId = config.client.id;
    const today = new Date().toISOString().split("T")[0];

    // Holdings
    const holdingValues = config.holdings.map(h => ({
      clientId,
      etfId: etfByTicker.get(h.ticker)!.id,
      shares: h.shares,
      marketValue: h.value,
      weight: h.weight,
      snapshotDate: today,
    }));
    await db.insert(holdingsTable).values(holdingValues);

    // Allowed ETFs
    const allowedEtfValues = config.allowedTickers.map(ticker => ({
      clientId,
      etfId: etfByTicker.get(ticker)!.id,
      minWeight: 0,
      maxWeight: 0.4,
      preferredFlag: ["SPY", "AGG", "GLD"].includes(ticker),
    }));
    await db.insert(clientAllowedEtfsTable).values(allowedEtfValues);

    // Optimization run
    const expectedReturn = config.client.riskProfile === "conservative" ? 0.055
      : config.client.riskProfile === "moderate" ? 0.078
      : config.client.riskProfile === "aggressive" ? 0.095
      : 0.11;
    const expectedVolatility = config.client.riskProfile === "conservative" ? 0.06
      : config.client.riskProfile === "moderate" ? 0.10
      : config.client.riskProfile === "aggressive" ? 0.15
      : 0.20;
    const expectedSharpe = (expectedReturn - 0.045) / expectedVolatility;

    const [optRun] = await db.insert(optimizationRunsTable).values({
      clientId,
      regimeName: currentRegime.primaryRegime,
      expectedReturn,
      expectedVolatility,
      expectedSharpe,
      status: "completed",
    }).returning();

    // Optimized weights (regime-adjusted target weights)
    const targetAllocs = config.holdings.map(h => ({
      ticker: h.ticker,
      targetWeight: h.weight + (Math.random() * 0.06 - 0.03),
    }));

    const weightValues = targetAllocs.map(t => ({
      runId: optRun.id,
      etfId: etfByTicker.get(t.ticker)!.id,
      targetWeight: Math.max(0.02, Math.min(0.45, t.targetWeight)),
    }));
    await db.insert(optimizedWeightsTable).values(weightValues);

    // Rebalance signal
    const driftScore = config.signalType === "no_action" ? 0.02
      : config.signalType === "light_rebalance" ? 0.12
      : config.signalType === "full_rebalance" ? 0.24
      : 0.31;

    const summaries: Record<string, string> = {
      no_action: `Portfolio is well-aligned with the optimal ${currentRegime.primaryRegime} allocation. No rebalancing needed at this time.`,
      light_rebalance: `Minor drift detected under ${currentRegime.primaryRegime} regime. Light rebalancing recommended to improve risk-adjusted returns.`,
      full_rebalance: `Significant deviation from optimal ${currentRegime.primaryRegime} allocation. Full rebalancing recommended to capture regime-specific alpha.`,
      defensive_shift: `Market regime transition detected. Defensive repositioning into low-volatility assets recommended to protect capital.`,
    };

    const [signal] = await db.insert(rebalanceSignalsTable).values({
      clientId,
      runId: optRun.id,
      signalType: config.signalType,
      driftScore,
      requiresAction: config.signalType !== "no_action",
      summaryText: summaries[config.signalType],
    }).returning();

    // Trades
    const tradeValues = config.holdings.map(h => {
      const target = targetAllocs.find(t => t.ticker === h.ticker);
      const targetWeight = target ? Math.max(0.02, Math.min(0.45, target.targetWeight)) : h.weight;
      const diff = targetWeight - h.weight;
      return {
        signalId: signal.id,
        etfId: etfByTicker.get(h.ticker)!.id,
        currentWeight: h.weight,
        targetWeight,
        weightDiff: diff,
        actionType: diff > 0.015 ? "buy" : diff < -0.015 ? "sell" : "hold",
      };
    });
    await db.insert(rebalanceTradesTable).values(tradeValues);

    // Performance snapshots (90 days)
    const totalValue = config.holdings.reduce((sum, h) => sum + h.value, 0);
    let cumReturn = 0;
    const perfValues = [];
    for (let i = 89; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dailyReturn = (Math.random() * 0.014 - 0.005) * (config.client.riskProfile === "conservative" ? 0.4 : 1);
      cumReturn = (1 + cumReturn) * (1 + dailyReturn) - 1;
      const benchmarkReturn = cumReturn * 0.9 + (Math.random() * 0.01 - 0.005);
      perfValues.push({
        clientId,
        date: date.toISOString().split("T")[0],
        portfolioValue: totalValue * (1 + cumReturn),
        dailyReturn,
        cumulativeReturn: cumReturn,
        volatilityRolling: expectedVolatility * (0.9 + Math.random() * 0.2),
        drawdown: Math.min(0, cumReturn - 0.05),
        benchmarkReturn,
      });
    }
    await db.insert(performanceSnapshotsTable).values(perfValues);

    // Reports
    await db.insert(reportsTable).values([
      {
        clientId,
        reportType: "weekly_signal",
        periodStart: (() => { const d = new Date(today); d.setDate(d.getDate() - 7); return d.toISOString().split("T")[0]; })(),
        periodEnd: today,
        emailStatus: "sent",
      },
      {
        clientId,
        reportType: "monthly_report",
        periodStart: (() => { const d = new Date(today); d.setMonth(d.getMonth() - 1); return d.toISOString().split("T")[0]; })(),
        periodEnd: today,
        emailStatus: "sent",
      },
    ]);
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
