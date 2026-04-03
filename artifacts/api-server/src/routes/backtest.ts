import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  clientsTable,
  etfsTable,
  holdingsTable,
  clientAllowedEtfsTable,
  marketRegimesTable,
} from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";

const router: IRouter = Router();

// ---------- Regime-specific expected DAILY returns by asset class ----------
// Based on documented historical regime behaviour; expressed as mean daily return + daily vol
type RegimeReturns = {
  "US Equity": [number, number];
  "US Tech": [number, number];
  "US Value": [number, number];
  "US Small Cap": [number, number];
  "International": [number, number];
  "Emerging Markets": [number, number];
  "Core Bonds": [number, number];
  "Long Duration": [number, number];
  "Inflation-Protected": [number, number];
  "Short Duration": [number, number];
  "Broad Bonds": [number, number];
  "Commodity": [number, number];
  "Real Estate": [number, number];
  "Energy": [number, number];
};

const REGIME_RETURNS: Record<string, RegimeReturns> = {
  bull_market: {
    "US Equity":            [0.00085, 0.0065],
    "US Tech":              [0.00120, 0.0090],
    "US Value":             [0.00070, 0.0060],
    "US Small Cap":         [0.00095, 0.0080],
    "International":        [0.00060, 0.0070],
    "Emerging Markets":     [0.00080, 0.0100],
    "Core Bonds":           [0.00010, 0.0020],
    "Long Duration":        [-0.00005, 0.0040],
    "Inflation-Protected":  [0.00020, 0.0025],
    "Short Duration":       [0.00015, 0.0008],
    "Broad Bonds":          [0.00012, 0.0018],
    "Commodity":            [0.00020, 0.0060],
    "Real Estate":          [0.00055, 0.0070],
    "Energy":               [0.00050, 0.0090],
  },
  bear_market: {
    "US Equity":            [-0.00130, 0.0120],
    "US Tech":              [-0.00180, 0.0160],
    "US Value":             [-0.00090, 0.0100],
    "US Small Cap":         [-0.00150, 0.0130],
    "International":        [-0.00110, 0.0110],
    "Emerging Markets":     [-0.00160, 0.0140],
    "Core Bonds":           [0.00040, 0.0025],
    "Long Duration":        [0.00080, 0.0050],
    "Inflation-Protected":  [0.00035, 0.0030],
    "Short Duration":       [0.00020, 0.0010],
    "Broad Bonds":          [0.00045, 0.0022],
    "Commodity":            [-0.00050, 0.0090],
    "Real Estate":          [-0.00100, 0.0110],
    "Energy":               [-0.00080, 0.0110],
  },
  high_inflation: {
    "US Equity":            [-0.00020, 0.0085],
    "US Tech":              [-0.00060, 0.0110],
    "US Value":             [0.00025, 0.0070],
    "US Small Cap":         [0.00010, 0.0090],
    "International":        [-0.00010, 0.0080],
    "Emerging Markets":     [0.00030, 0.0110],
    "Core Bonds":           [-0.00040, 0.0030],
    "Long Duration":        [-0.00090, 0.0060],
    "Inflation-Protected":  [0.00060, 0.0025],
    "Short Duration":       [0.00025, 0.0012],
    "Broad Bonds":          [-0.00035, 0.0028],
    "Commodity":            [0.00130, 0.0100],
    "Real Estate":          [0.00045, 0.0075],
    "Energy":               [0.00120, 0.0110],
  },
  recession: {
    "US Equity":            [-0.00080, 0.0110],
    "US Tech":              [-0.00100, 0.0130],
    "US Value":             [-0.00060, 0.0090],
    "US Small Cap":         [-0.00100, 0.0120],
    "International":        [-0.00070, 0.0100],
    "Emerging Markets":     [-0.00090, 0.0130],
    "Core Bonds":           [0.00055, 0.0020],
    "Long Duration":        [0.00090, 0.0040],
    "Inflation-Protected":  [0.00030, 0.0025],
    "Short Duration":       [0.00030, 0.0010],
    "Broad Bonds":          [0.00050, 0.0018],
    "Commodity":            [-0.00060, 0.0090],
    "Real Estate":          [-0.00070, 0.0100],
    "Energy":               [-0.00090, 0.0110],
  },
  high_rates: {
    "US Equity":            [0.00010, 0.0080],
    "US Tech":              [-0.00040, 0.0110],
    "US Value":             [0.00035, 0.0070],
    "US Small Cap":         [-0.00010, 0.0085],
    "International":        [0.00005, 0.0080],
    "Emerging Markets":     [-0.00020, 0.0110],
    "Core Bonds":           [-0.00025, 0.0030],
    "Long Duration":        [-0.00080, 0.0060],
    "Inflation-Protected":  [0.00010, 0.0025],
    "Short Duration":       [0.00035, 0.0010],
    "Broad Bonds":          [-0.00020, 0.0028],
    "Commodity":            [0.00030, 0.0080],
    "Real Estate":          [-0.00040, 0.0080],
    "Energy":               [0.00040, 0.0100],
  },
  rate_cuts: {
    "US Equity":            [0.00070, 0.0075],
    "US Tech":              [0.00100, 0.0100],
    "US Value":             [0.00055, 0.0065],
    "US Small Cap":         [0.00080, 0.0090],
    "International":        [0.00060, 0.0080],
    "Emerging Markets":     [0.00075, 0.0110],
    "Core Bonds":           [0.00050, 0.0022],
    "Long Duration":        [0.00090, 0.0045],
    "Inflation-Protected":  [0.00035, 0.0025],
    "Short Duration":       [0.00020, 0.0010],
    "Broad Bonds":          [0.00045, 0.0020],
    "Commodity":            [0.00025, 0.0070],
    "Real Estate":          [0.00065, 0.0070],
    "Energy":               [0.00040, 0.0090],
  },
  geopolitical_risk: {
    "US Equity":            [-0.00040, 0.0100],
    "US Tech":              [-0.00060, 0.0120],
    "US Value":             [-0.00020, 0.0085],
    "US Small Cap":         [-0.00050, 0.0105],
    "International":        [-0.00060, 0.0120],
    "Emerging Markets":     [-0.00080, 0.0140],
    "Core Bonds":           [0.00030, 0.0025],
    "Long Duration":        [0.00050, 0.0040],
    "Inflation-Protected":  [0.00025, 0.0028],
    "Short Duration":       [0.00025, 0.0012],
    "Broad Bonds":          [0.00028, 0.0022],
    "Commodity":            [0.00080, 0.0100],
    "Real Estate":          [-0.00030, 0.0090],
    "Energy":               [0.00090, 0.0120],
  },
  neutral: {
    "US Equity":            [0.00035, 0.0065],
    "US Tech":              [0.00040, 0.0080],
    "US Value":             [0.00030, 0.0060],
    "US Small Cap":         [0.00038, 0.0070],
    "International":        [0.00025, 0.0070],
    "Emerging Markets":     [0.00030, 0.0090],
    "Core Bonds":           [0.00020, 0.0020],
    "Long Duration":        [0.00025, 0.0035],
    "Inflation-Protected":  [0.00018, 0.0020],
    "Short Duration":       [0.00015, 0.0008],
    "Broad Bonds":          [0.00018, 0.0018],
    "Commodity":            [0.00015, 0.0060],
    "Real Estate":          [0.00028, 0.0060],
    "Energy":               [0.00020, 0.0075],
  },
};

// S&P 500 (benchmark) daily returns by regime
const BENCHMARK_DAILY: Record<string, [number, number]> = {
  bull_market:      [0.00080, 0.0060],
  bear_market:      [-0.00120, 0.0110],
  high_inflation:   [-0.00015, 0.0080],
  recession:        [-0.00075, 0.0100],
  high_rates:       [0.00015, 0.0075],
  rate_cuts:        [0.00065, 0.0070],
  geopolitical_risk:[-0.00035, 0.0095],
  neutral:          [0.00030, 0.0060],
};

// Asset class mapping per ticker
const ETF_ASSET_CLASS: Record<string, keyof RegimeReturns> = {
  SPY: "US Equity",
  QQQ: "US Tech",
  VTV: "US Value",
  IWM: "US Small Cap",
  EFA: "International",
  EEM: "Emerging Markets",
  AGG: "Core Bonds",
  TLT: "Long Duration",
  TIPS: "Inflation-Protected",
  SHY: "Short Duration",
  BND: "Broad Bonds",
  GLD: "Commodity",
  VNQ: "Real Estate",
  XLE: "Energy",
};

// Regime-optimal weights by risk profile
const REGIME_OPTIMAL_WEIGHTS: Record<string, Record<string, Record<string, number>>> = {
  bull_market: {
    conservative:   { SPY: 0.25, AGG: 0.35, BND: 0.20, TIPS: 0.10, GLD: 0.05, SHY: 0.05 },
    moderate:       { SPY: 0.40, QQQ: 0.10, EFA: 0.10, AGG: 0.20, BND: 0.10, GLD: 0.05, VNQ: 0.05 },
    aggressive:     { SPY: 0.35, QQQ: 0.25, IWM: 0.15, EFA: 0.10, EEM: 0.08, GLD: 0.04, VNQ: 0.03 },
    very_aggressive:{ QQQ: 0.35, SPY: 0.25, IWM: 0.20, EEM: 0.12, EFA: 0.05, GLD: 0.03 },
  },
  bear_market: {
    conservative:   { AGG: 0.40, BND: 0.25, TLT: 0.15, SHY: 0.10, GLD: 0.10 },
    moderate:       { AGG: 0.30, TLT: 0.20, GLD: 0.15, TIPS: 0.15, SHY: 0.10, SPY: 0.10 },
    aggressive:     { AGG: 0.25, GLD: 0.20, TLT: 0.20, TIPS: 0.15, SHY: 0.10, SPY: 0.10 },
    very_aggressive:{ GLD: 0.25, TLT: 0.20, AGG: 0.20, TIPS: 0.15, SPY: 0.10, SHY: 0.10 },
  },
  high_inflation: {
    conservative:   { TIPS: 0.35, AGG: 0.20, GLD: 0.20, XLE: 0.10, SHY: 0.10, VNQ: 0.05 },
    moderate:       { TIPS: 0.25, GLD: 0.20, XLE: 0.15, VNQ: 0.15, AGG: 0.15, SPY: 0.10 },
    aggressive:     { XLE: 0.25, GLD: 0.20, VNQ: 0.20, TIPS: 0.15, SPY: 0.10, EEM: 0.10 },
    very_aggressive:{ XLE: 0.30, GLD: 0.25, EEM: 0.15, VNQ: 0.15, TIPS: 0.10, SPY: 0.05 },
  },
  recession: {
    conservative:   { AGG: 0.45, TLT: 0.25, SHY: 0.15, GLD: 0.10, TIPS: 0.05 },
    moderate:       { AGG: 0.30, TLT: 0.25, GLD: 0.15, TIPS: 0.15, SHY: 0.10, SPY: 0.05 },
    aggressive:     { TLT: 0.30, GLD: 0.20, AGG: 0.20, TIPS: 0.15, SHY: 0.10, SPY: 0.05 },
    very_aggressive:{ TLT: 0.30, GLD: 0.25, TIPS: 0.20, AGG: 0.15, SHY: 0.10 },
  },
  high_rates: {
    conservative:   { SHY: 0.40, AGG: 0.25, TIPS: 0.15, GLD: 0.10, SPY: 0.10 },
    moderate:       { SHY: 0.25, AGG: 0.20, VTV: 0.20, XLE: 0.15, TIPS: 0.10, GLD: 0.10 },
    aggressive:     { VTV: 0.25, XLE: 0.20, SHY: 0.20, AGG: 0.15, EEM: 0.10, GLD: 0.10 },
    very_aggressive:{ XLE: 0.25, VTV: 0.20, EEM: 0.20, SHY: 0.15, GLD: 0.10, AGG: 0.10 },
  },
  rate_cuts: {
    conservative:   { AGG: 0.30, TLT: 0.25, SPY: 0.20, VNQ: 0.10, TIPS: 0.10, GLD: 0.05 },
    moderate:       { SPY: 0.30, TLT: 0.20, AGG: 0.15, QQQ: 0.15, VNQ: 0.10, GLD: 0.10 },
    aggressive:     { SPY: 0.30, QQQ: 0.25, TLT: 0.15, VNQ: 0.15, EFA: 0.10, GLD: 0.05 },
    very_aggressive:{ QQQ: 0.35, SPY: 0.25, IWM: 0.15, TLT: 0.15, EEM: 0.07, GLD: 0.03 },
  },
  geopolitical_risk: {
    conservative:   { GLD: 0.25, AGG: 0.30, SHY: 0.20, TIPS: 0.15, TLT: 0.10 },
    moderate:       { GLD: 0.25, XLE: 0.15, AGG: 0.25, TIPS: 0.15, SHY: 0.15, SPY: 0.05 },
    aggressive:     { GLD: 0.25, XLE: 0.20, TIPS: 0.15, AGG: 0.20, SHY: 0.10, SPY: 0.10 },
    very_aggressive:{ GLD: 0.30, XLE: 0.25, TIPS: 0.15, AGG: 0.15, SHY: 0.10, EEM: 0.05 },
  },
  neutral: {
    conservative:   { AGG: 0.35, BND: 0.25, SPY: 0.20, GLD: 0.10, TIPS: 0.10 },
    moderate:       { SPY: 0.35, AGG: 0.25, EFA: 0.15, GLD: 0.10, BND: 0.10, VNQ: 0.05 },
    aggressive:     { SPY: 0.30, QQQ: 0.20, EFA: 0.15, IWM: 0.15, AGG: 0.10, GLD: 0.10 },
    very_aggressive:{ QQQ: 0.30, SPY: 0.25, IWM: 0.20, EEM: 0.15, EFA: 0.07, GLD: 0.03 },
  },
};

// Seeded pseudo-random number generator for reproducible results
function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

function gaussianNoise(rng: () => number): number {
  // Box-Muller transform
  const u1 = Math.max(1e-10, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

router.get("/clients/:clientId/backtest", async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);

    const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
    if (!client) {
      return res.status(404).json({ error: "not_found", message: "Client not found" });
    }

    // Get all regime periods, sorted chronologically
    const regimes = await db.select().from(marketRegimesTable).orderBy(asc(marketRegimesTable.date));
    if (regimes.length === 0) {
      return res.status(400).json({ error: "no_data", message: "No regime history found" });
    }

    // Build regime periods (each ends at the next one's start)
    const regimePeriods: Array<{ regime: string; start: Date; end: Date; confidenceScore: number; explanation: string }> = [];
    for (let i = 0; i < regimes.length; i++) {
      const start = new Date(regimes[i].date);
      const end = i < regimes.length - 1
        ? new Date(new Date(regimes[i + 1].date).getTime() - 86400000)
        : new Date(); // today
      regimePeriods.push({
        regime: regimes[i].primaryRegime,
        start,
        end,
        confidenceScore: regimes[i].confidenceScore,
        explanation: regimes[i].explanation,
      });
    }

    const overallStart = regimePeriods[0].start;
    const overallEnd = regimePeriods[regimePeriods.length - 1].end;
    const initialValue = 100000;

    const riskProfile = client.riskProfile as string;

    // Simulate daily series
    const dailySeries: Array<{
      date: string;
      portfolioValue: number;
      benchmarkValue: number;
      regime: string;
      dailyReturn: number;
      benchmarkDailyReturn: number;
      drawdown: number;
    }> = [];

    let portfolioValue = initialValue;
    let benchmarkValue = initialValue;
    let peakPortfolio = initialValue;
    let seed = clientId * 31337;

    const resultRegimePeriods: Array<{
      regime: string;
      startDate: string;
      endDate: string;
      days: number;
      periodReturn: number;
      benchmarkReturn: number;
      excessReturn: number;
      confidenceScore: number;
      explanation: string;
      allocation: Array<{ ticker: string; weight: number; assetClass: string }>;
    }> = [];

    const allocationHistory: Array<{
      regime: string;
      startDate: string;
      weights: Array<{ ticker: string; weight: number; assetClass: string }>;
    }> = [];

    for (const period of regimePeriods) {
      const rng = seededRng(seed++);
      const regime = period.regime;
      const regimeReturns = REGIME_RETURNS[regime] ?? REGIME_RETURNS.neutral;
      const benchmarkStats = BENCHMARK_DAILY[regime] ?? BENCHMARK_DAILY.neutral;

      // Pick optimal weights for this regime + risk profile
      const optimalWeights = REGIME_OPTIMAL_WEIGHTS[regime]?.[riskProfile]
        ?? REGIME_OPTIMAL_WEIGHTS.neutral.moderate;

      const alloc: Array<{ ticker: string; weight: number; assetClass: string }> = Object.entries(optimalWeights)
        .map(([ticker, weight]) => ({
          ticker,
          weight,
          assetClass: ETF_ASSET_CLASS[ticker] ?? "US Equity",
        }));

      allocationHistory.push({ regime, startDate: period.start.toISOString().split("T")[0], weights: alloc });

      const periodStartValue = portfolioValue;
      const periodStartBenchmark = benchmarkValue;
      const periodDays: typeof dailySeries = [];

      // Walk through each calendar day in this period
      const cur = new Date(period.start);
      while (cur <= period.end) {
        // Skip weekends (rough approximation of trading days)
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) {
          // Portfolio daily return = weighted sum of ETF returns
          let portReturn = 0;
          for (const pos of alloc) {
            const assetClass = pos.assetClass as keyof RegimeReturns;
            const [mu, sigma] = regimeReturns[assetClass] ?? [0.0003, 0.007];
            portReturn += pos.weight * (mu + sigma * gaussianNoise(rng));
          }

          // Benchmark return (S&P 500)
          const [bMu, bSig] = benchmarkStats;
          const benchReturn = bMu + bSig * gaussianNoise(rng);

          portfolioValue *= (1 + portReturn);
          benchmarkValue *= (1 + benchReturn);
          peakPortfolio = Math.max(peakPortfolio, portfolioValue);
          const drawdown = (portfolioValue - peakPortfolio) / peakPortfolio;

          periodDays.push({
            date: cur.toISOString().split("T")[0],
            portfolioValue,
            benchmarkValue,
            regime,
            dailyReturn: portReturn,
            benchmarkDailyReturn: benchReturn,
            drawdown,
          });
        }
        cur.setDate(cur.getDate() + 1);
      }

      dailySeries.push(...periodDays);

      const periodReturn = (portfolioValue - periodStartValue) / periodStartValue;
      const periodBenchReturn = (benchmarkValue - periodStartBenchmark) / periodStartBenchmark;

      resultRegimePeriods.push({
        regime,
        startDate: period.start.toISOString().split("T")[0],
        endDate: period.end.toISOString().split("T")[0],
        days: periodDays.length,
        periodReturn,
        benchmarkReturn: periodBenchReturn,
        excessReturn: periodReturn - periodBenchReturn,
        confidenceScore: period.confidenceScore,
        explanation: period.explanation,
        allocation: alloc,
      });
    }

    // Overall summary statistics
    const totalReturn = (portfolioValue - initialValue) / initialValue;
    const totalBenchReturn = (benchmarkValue - initialValue) / initialValue;
    const totalDays = dailySeries.length;
    const tradingYears = totalDays / 252;

    const annualizedReturn = Math.pow(1 + totalReturn, 1 / tradingYears) - 1;

    const dailyReturns = dailySeries.map(d => d.dailyReturn);
    const avgDailyReturn = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const variance = dailyReturns.reduce((a, b) => a + Math.pow(b - avgDailyReturn, 2), 0) / dailyReturns.length;
    const dailyVol = Math.sqrt(variance);
    const annualizedVolatility = dailyVol * Math.sqrt(252);

    const riskFreeRate = 0.045;
    const sharpeRatio = annualizedVolatility > 0
      ? (annualizedReturn - riskFreeRate) / annualizedVolatility
      : 0;

    const maxDrawdown = Math.min(0, ...dailySeries.map(d => d.drawdown));
    const calmarRatio = maxDrawdown !== 0 ? annualizedReturn / Math.abs(maxDrawdown) : 0;

    const bestPeriod = resultRegimePeriods.reduce((best, p) =>
      p.periodReturn > best.periodReturn ? p : best, resultRegimePeriods[0]);
    const worstPeriod = resultRegimePeriods.reduce((worst, p) =>
      p.periodReturn < worst.periodReturn ? p : worst, resultRegimePeriods[0]);

    res.json({
      clientId,
      portfolioName: client.portfolioName,
      startDate: overallStart.toISOString().split("T")[0],
      endDate: overallEnd.toISOString().split("T")[0],
      initialValue,
      summary: {
        totalReturn,
        benchmarkReturn: totalBenchReturn,
        excessReturn: totalReturn - totalBenchReturn,
        annualizedReturn,
        annualizedVolatility,
        sharpeRatio,
        maxDrawdown,
        calmarRatio,
        totalDays,
        regimeSwitches: regimePeriods.length - 1,
        bestRegimePeriod: bestPeriod.regime,
        worstRegimePeriod: worstPeriod.regime,
      },
      regimePeriods: resultRegimePeriods,
      dailySeries,
      allocationHistory,
    });
  } catch (err) {
    req.log.error({ err }, "Backtest failed");
    res.status(500).json({ error: "internal_error", message: "Backtest simulation failed" });
  }
});

export default router;
