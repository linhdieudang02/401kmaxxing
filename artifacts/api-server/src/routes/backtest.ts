import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  clientsTable,
  marketRegimesTable,
  backtestRunsTable,
  backtestRegimePeriodsTable,
  backtestDayPointsTable,
  backtestAllocationsTable,
} from "@workspace/db/schema";
import { eq, asc, desc } from "drizzle-orm";

const router: IRouter = Router();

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
    "US Equity": [0.00085, 0.0065],
    "US Tech": [0.0012, 0.009],
    "US Value": [0.0007, 0.006],
    "US Small Cap": [0.00095, 0.008],
    "International": [0.0006, 0.007],
    "Emerging Markets": [0.0008, 0.01],
    "Core Bonds": [0.0001, 0.002],
    "Long Duration": [-0.00005, 0.004],
    "Inflation-Protected": [0.0002, 0.0025],
    "Short Duration": [0.00015, 0.0008],
    "Broad Bonds": [0.00012, 0.0018],
    "Commodity": [0.0002, 0.006],
    "Real Estate": [0.00055, 0.007],
    "Energy": [0.0005, 0.009],
  },
  bear_market: {
    "US Equity": [-0.0013, 0.012],
    "US Tech": [-0.0018, 0.016],
    "US Value": [-0.0009, 0.01],
    "US Small Cap": [-0.0015, 0.013],
    "International": [-0.0011, 0.011],
    "Emerging Markets": [-0.0016, 0.014],
    "Core Bonds": [0.0004, 0.0025],
    "Long Duration": [0.0008, 0.005],
    "Inflation-Protected": [0.00035, 0.003],
    "Short Duration": [0.0002, 0.001],
    "Broad Bonds": [0.00045, 0.0022],
    "Commodity": [-0.0005, 0.009],
    "Real Estate": [-0.001, 0.011],
    "Energy": [-0.0008, 0.011],
  },
  high_inflation: {
    "US Equity": [-0.0002, 0.0085],
    "US Tech": [-0.0006, 0.011],
    "US Value": [0.00025, 0.007],
    "US Small Cap": [0.0001, 0.009],
    "International": [-0.0001, 0.008],
    "Emerging Markets": [0.0003, 0.011],
    "Core Bonds": [-0.0004, 0.003],
    "Long Duration": [-0.0009, 0.006],
    "Inflation-Protected": [0.0006, 0.0025],
    "Short Duration": [0.00025, 0.0012],
    "Broad Bonds": [-0.00035, 0.0028],
    "Commodity": [0.0013, 0.01],
    "Real Estate": [0.00045, 0.0075],
    "Energy": [0.0012, 0.011],
  },
  recession: {
    "US Equity": [-0.0008, 0.011],
    "US Tech": [-0.001, 0.013],
    "US Value": [-0.0006, 0.009],
    "US Small Cap": [-0.001, 0.012],
    "International": [-0.0007, 0.01],
    "Emerging Markets": [-0.0009, 0.013],
    "Core Bonds": [0.00055, 0.002],
    "Long Duration": [0.0009, 0.004],
    "Inflation-Protected": [0.0003, 0.0025],
    "Short Duration": [0.0003, 0.001],
    "Broad Bonds": [0.0005, 0.0018],
    "Commodity": [-0.0006, 0.009],
    "Real Estate": [-0.0007, 0.01],
    "Energy": [-0.0009, 0.011],
  },
  high_rates: {
    "US Equity": [0.0001, 0.008],
    "US Tech": [-0.0004, 0.011],
    "US Value": [0.00035, 0.007],
    "US Small Cap": [-0.0001, 0.0085],
    "International": [0.00005, 0.008],
    "Emerging Markets": [-0.0002, 0.011],
    "Core Bonds": [-0.00025, 0.003],
    "Long Duration": [-0.0008, 0.006],
    "Inflation-Protected": [0.0001, 0.0025],
    "Short Duration": [0.00035, 0.001],
    "Broad Bonds": [-0.0002, 0.0028],
    "Commodity": [0.0003, 0.008],
    "Real Estate": [-0.0004, 0.008],
    "Energy": [0.0004, 0.01],
  },
  rate_cuts: {
    "US Equity": [0.0007, 0.0075],
    "US Tech": [0.001, 0.01],
    "US Value": [0.00055, 0.0065],
    "US Small Cap": [0.0008, 0.009],
    "International": [0.0006, 0.008],
    "Emerging Markets": [0.00075, 0.011],
    "Core Bonds": [0.0005, 0.0022],
    "Long Duration": [0.0009, 0.0045],
    "Inflation-Protected": [0.00035, 0.0025],
    "Short Duration": [0.0002, 0.001],
    "Broad Bonds": [0.00045, 0.002],
    "Commodity": [0.00025, 0.007],
    "Real Estate": [0.00065, 0.007],
    "Energy": [0.0004, 0.009],
  },
  geopolitical_risk: {
    "US Equity": [-0.0004, 0.01],
    "US Tech": [-0.0006, 0.012],
    "US Value": [-0.0002, 0.0085],
    "US Small Cap": [-0.0005, 0.0105],
    "International": [-0.0006, 0.012],
    "Emerging Markets": [-0.0008, 0.014],
    "Core Bonds": [0.0003, 0.0025],
    "Long Duration": [0.0005, 0.004],
    "Inflation-Protected": [0.00025, 0.0028],
    "Short Duration": [0.00025, 0.0012],
    "Broad Bonds": [0.00028, 0.0022],
    "Commodity": [0.0008, 0.01],
    "Real Estate": [-0.0003, 0.009],
    "Energy": [0.0009, 0.012],
  },
  neutral: {
    "US Equity": [0.00035, 0.0065],
    "US Tech": [0.0004, 0.008],
    "US Value": [0.0003, 0.006],
    "US Small Cap": [0.00038, 0.007],
    "International": [0.00025, 0.007],
    "Emerging Markets": [0.0003, 0.009],
    "Core Bonds": [0.0002, 0.002],
    "Long Duration": [0.00025, 0.0035],
    "Inflation-Protected": [0.00018, 0.002],
    "Short Duration": [0.00015, 0.0008],
    "Broad Bonds": [0.00018, 0.0018],
    "Commodity": [0.00015, 0.006],
    "Real Estate": [0.00028, 0.006],
    "Energy": [0.0002, 0.0075],
  },
};

const BENCHMARK_DAILY: Record<string, [number, number]> = {
  bull_market: [0.0008, 0.006],
  bear_market: [-0.0012, 0.011],
  high_inflation: [-0.00015, 0.008],
  recession: [-0.00075, 0.01],
  high_rates: [0.00015, 0.0075],
  rate_cuts: [0.00065, 0.007],
  geopolitical_risk: [-0.00035, 0.0095],
  neutral: [0.0003, 0.006],
};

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
  AAXJ: "International",
  ACWI: "International",
  ACWV: "International",
  ACWX: "International",
  AIA: "International",
  AIQ: "US Tech",
  AIRR: "US Small Cap",
  ALTL: "US Equity",
  AMLP: "Energy",
  ANGL: "Core Bonds",
  AOA: "US Equity",
  AOK: "Broad Bonds",
  AOM: "Broad Bonds",
  AOR: "US Equity",
  ARKG: "US Tech",
  ARKK: "US Tech",
  ARKW: "US Tech",
  ASHR: "International",
  AVDE: "International",
  AVDV: "International",
  AVEM: "Emerging Markets",
  AVLV: "US Value",
  AVSC: "US Small Cap",
  AVUS: "US Equity",
  AVUV: "US Small Cap",
  BAB: "Broad Bonds",
  BBAG: "Broad Bonds",
  BBAX: "International",
  BBCA: "International",
  BBEU: "International",
  BBHY: "Core Bonds",
  BBIN: "International",
  BBJP: "International",
  BBMC: "US Small Cap",
  BBUS: "US Equity",
  BIL: "Short Duration",
  BILS: "Short Duration",
  BINC: "Core Bonds",
  BIV: "Broad Bonds",
  BIZD: "US Equity",
  BKAG: "Broad Bonds",
  BKLC: "US Equity",
  BKLN: "Short Duration",
  BLV: "Long Duration",
  BNDX: "Broad Bonds",
  BOND: "Broad Bonds",
  BOTZ: "US Tech",
  BOXX: "Short Duration",
  BSCO: "Core Bonds",
  BSCP: "Core Bonds",
  BSCQ: "Core Bonds",
  BSCR: "Core Bonds",
  BSCS: "Core Bonds",
  BSCT: "Core Bonds",
  BSJP: "Core Bonds",
  BSV: "Short Duration",
  BSVO: "US Small Cap",
  BUFD: "Broad Bonds",
  BUFR: "Broad Bonds",
  BWX: "Broad Bonds",
  CALF: "US Small Cap",
  CDC: "US Equity",
  CFO: "US Equity",
  CGCB: "Broad Bonds",
  CGCP: "Broad Bonds",
  CGDG: "US Equity",
  CGDV: "US Value",
  CGGO: "US Equity",
  CDEI: "US Equity",
  CVIE: "International",
  CVLC: "US Equity",
  CVMC: "US Small Cap",
  CVSB: "Short Duration",
  CVSE: "US Equity",
  EVHY: "Core Bonds",
  EVIM: "Broad Bonds",
  EVLN: "Short Duration",
  EVSB: "Short Duration",
  EVSD: "Short Duration",
  EVSM: "Broad Bonds",
  EVTR: "Broad Bonds",
  EVYM: "Broad Bonds",
  PAPI: "US Equity",
  PEPS: "US Equity",
  PHEQ: "US Equity",
};

const REGIME_OPTIMAL_WEIGHTS: Record<string, Record<string, Record<string, number>>> = {
  bull_market: {
    conservative: { SPY: 0.25, AGG: 0.35, BND: 0.2, TIPS: 0.1, GLD: 0.05, SHY: 0.05 },
    moderate: { SPY: 0.4, QQQ: 0.1, EFA: 0.1, AGG: 0.2, BND: 0.1, GLD: 0.05, VNQ: 0.05 },
    aggressive: { SPY: 0.35, QQQ: 0.25, IWM: 0.15, EFA: 0.1, EEM: 0.08, GLD: 0.04, VNQ: 0.03 },
    very_aggressive: { QQQ: 0.35, SPY: 0.25, IWM: 0.2, EEM: 0.12, EFA: 0.05, GLD: 0.03 },
  },
  bear_market: {
    conservative: { AGG: 0.4, BND: 0.25, TLT: 0.15, SHY: 0.1, GLD: 0.1 },
    moderate: { AGG: 0.3, TLT: 0.2, GLD: 0.15, TIPS: 0.15, SHY: 0.1, SPY: 0.1 },
    aggressive: { AGG: 0.25, GLD: 0.2, TLT: 0.2, TIPS: 0.15, SHY: 0.1, SPY: 0.1 },
    very_aggressive: { GLD: 0.25, TLT: 0.2, AGG: 0.2, TIPS: 0.15, SPY: 0.1, SHY: 0.1 },
  },
  high_inflation: {
    conservative: { TIPS: 0.35, AGG: 0.2, GLD: 0.2, XLE: 0.1, SHY: 0.1, VNQ: 0.05 },
    moderate: { TIPS: 0.25, GLD: 0.2, XLE: 0.15, VNQ: 0.15, AGG: 0.15, SPY: 0.1 },
    aggressive: { XLE: 0.25, GLD: 0.2, VNQ: 0.2, TIPS: 0.15, SPY: 0.1, EEM: 0.1 },
    very_aggressive: { XLE: 0.3, GLD: 0.25, EEM: 0.15, VNQ: 0.15, TIPS: 0.1, SPY: 0.05 },
  },
  recession: {
    conservative: { AGG: 0.45, TLT: 0.25, SHY: 0.15, GLD: 0.1, TIPS: 0.05 },
    moderate: { AGG: 0.3, TLT: 0.25, GLD: 0.15, TIPS: 0.15, SHY: 0.1, SPY: 0.05 },
    aggressive: { TLT: 0.3, GLD: 0.2, AGG: 0.2, TIPS: 0.15, SHY: 0.1, SPY: 0.05 },
    very_aggressive: { TLT: 0.3, GLD: 0.25, TIPS: 0.2, AGG: 0.15, SHY: 0.1 },
  },
  high_rates: {
    conservative: { SHY: 0.4, AGG: 0.25, TIPS: 0.15, GLD: 0.1, SPY: 0.1 },
    moderate: { SHY: 0.25, AGG: 0.2, VTV: 0.2, XLE: 0.15, TIPS: 0.1, GLD: 0.1 },
    aggressive: { VTV: 0.25, XLE: 0.2, SHY: 0.2, AGG: 0.15, EEM: 0.1, GLD: 0.1 },
    very_aggressive: { XLE: 0.25, VTV: 0.2, EEM: 0.2, SHY: 0.15, GLD: 0.1, AGG: 0.1 },
  },
  rate_cuts: {
    conservative: { AGG: 0.3, TLT: 0.25, SPY: 0.2, VNQ: 0.1, TIPS: 0.1, GLD: 0.05 },
    moderate: { SPY: 0.3, TLT: 0.2, AGG: 0.15, QQQ: 0.15, VNQ: 0.1, GLD: 0.1 },
    aggressive: { SPY: 0.3, QQQ: 0.25, TLT: 0.15, VNQ: 0.15, EFA: 0.1, GLD: 0.05 },
    very_aggressive: { QQQ: 0.35, SPY: 0.25, IWM: 0.15, TLT: 0.15, EEM: 0.07, GLD: 0.03 },
  },
  geopolitical_risk: {
    conservative: { GLD: 0.25, AGG: 0.3, SHY: 0.2, TIPS: 0.15, TLT: 0.1 },
    moderate: { GLD: 0.25, XLE: 0.15, AGG: 0.25, TIPS: 0.15, SHY: 0.15, SPY: 0.05 },
    aggressive: { GLD: 0.25, XLE: 0.2, TIPS: 0.15, AGG: 0.2, SHY: 0.1, SPY: 0.1 },
    very_aggressive: { GLD: 0.3, XLE: 0.25, TIPS: 0.15, AGG: 0.15, SHY: 0.1, EEM: 0.05 },
  },
  neutral: {
    conservative: { AGG: 0.35, BND: 0.25, SPY: 0.2, GLD: 0.1, TIPS: 0.1 },
    moderate: { SPY: 0.35, AGG: 0.25, EFA: 0.15, GLD: 0.1, BND: 0.1, VNQ: 0.05 },
    aggressive: { SPY: 0.3, QQQ: 0.2, EFA: 0.15, IWM: 0.15, AGG: 0.1, GLD: 0.1 },
    very_aggressive: { QQQ: 0.3, SPY: 0.25, IWM: 0.2, EEM: 0.15, EFA: 0.07, GLD: 0.03 },
  },
};

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

function gaussianNoise(rng: () => number): number {
  const u1 = Math.max(1e-10, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

router.get("/clients/:clientId/backtest", async (req, res) => {
  try {
    const clientId = parseInt(req.params.clientId);
    const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
    if (!client) return res.status(404).json({ error: "not_found", message: "Client not found" });

    const regimes = await db.select().from(marketRegimesTable).orderBy(asc(marketRegimesTable.date));
    if (regimes.length === 0) return res.status(400).json({ error: "no_data", message: "No regime history found" });

    const regimePeriods = regimes.map((regime, i) => {
      const start = new Date(regime.date);
      const end = i < regimes.length - 1 ? new Date(new Date(regimes[i + 1].date).getTime() - 86400000) : new Date();
      return { regime: regime.primaryRegime, start, end, confidenceScore: regime.confidenceScore, explanation: regime.explanation };
    });

    const overallStart = regimePeriods[0].start;
    const overallEnd = regimePeriods[regimePeriods.length - 1].end;
    const initialValue = 100000;
    const riskProfile = client.riskProfile as string;
    let portfolioValue = initialValue;
    let benchmarkValue = initialValue;
    let peakPortfolio = initialValue;
    let seed = clientId * 31337;

    const dailySeries: Array<{ date: string; portfolioValue: number; benchmarkValue: number; regime: string; dailyReturn: number; benchmarkDailyReturn: number; drawdown: number }> = [];
    const summaryPeriods: Array<{ regime: string; startDate: string; endDate: string; days: number; periodReturn: number; benchmarkReturn: number; excessReturn: number; confidenceScore: number; explanation: string; allocation: Array<{ ticker: string; weight: number; assetClass: string }> }> = [];
    const allocationHistory: Array<{ regime: string; startDate: string; weights: Array<{ ticker: string; weight: number; assetClass: string }> }> = [];

    for (const period of regimePeriods) {
      const rng = seededRng(seed++);
      const regimeReturns = REGIME_RETURNS[period.regime] ?? REGIME_RETURNS.neutral;
      const benchmarkStats = BENCHMARK_DAILY[period.regime] ?? BENCHMARK_DAILY.neutral;
      const optimalWeights = REGIME_OPTIMAL_WEIGHTS[period.regime]?.[riskProfile] ?? REGIME_OPTIMAL_WEIGHTS.neutral.moderate;
      const allocation = Object.entries(optimalWeights).map(([ticker, weight]) => ({ ticker, weight, assetClass: ETF_ASSET_CLASS[ticker] ?? "US Equity" }));

      allocationHistory.push({ regime: period.regime, startDate: period.start.toISOString().split("T")[0], weights: allocation });
      const periodStartValue = portfolioValue;
      const periodStartBenchmark = benchmarkValue;
      const periodDays: typeof dailySeries = [];

      const cur = new Date(period.start);
      while (cur <= period.end) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) {
          let portReturn = 0;
          for (const pos of allocation) {
            const [mu, sigma] = regimeReturns[pos.assetClass] ?? [0.0003, 0.007];
            portReturn += pos.weight * (mu + sigma * gaussianNoise(rng));
          }
          const [bMu, bSig] = benchmarkStats;
          const benchReturn = bMu + bSig * gaussianNoise(rng);
          portfolioValue *= (1 + portReturn);
          benchmarkValue *= (1 + benchReturn);
          peakPortfolio = Math.max(peakPortfolio, portfolioValue);
          const drawdown = (portfolioValue - peakPortfolio) / peakPortfolio;
          periodDays.push({ date: cur.toISOString().split("T")[0], portfolioValue, benchmarkValue, regime: period.regime, dailyReturn: portReturn, benchmarkDailyReturn: benchReturn, drawdown });
        }
        cur.setDate(cur.getDate() + 1);
      }

      dailySeries.push(...periodDays);
      const periodReturn = (portfolioValue - periodStartValue) / periodStartValue;
      const periodBenchReturn = (benchmarkValue - periodStartBenchmark) / periodStartBenchmark;
      summaryPeriods.push({
        regime: period.regime,
        startDate: period.start.toISOString().split("T")[0],
        endDate: period.end.toISOString().split("T")[0],
        days: periodDays.length,
        periodReturn,
        benchmarkReturn: periodBenchReturn,
        excessReturn: periodReturn - periodBenchReturn,
        confidenceScore: period.confidenceScore,
        explanation: period.explanation,
        allocation,
      });
    }

    const totalReturn = (portfolioValue - initialValue) / initialValue;
    const benchmarkReturn = (benchmarkValue - initialValue) / initialValue;
    const totalDays = dailySeries.length;
    const tradingYears = totalDays / 252;
    const annualizedReturn = Math.pow(1 + totalReturn, 1 / tradingYears) - 1;
    const dailyReturns = dailySeries.map(d => d.dailyReturn);
    const avgDailyReturn = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const variance = dailyReturns.reduce((a, b) => a + Math.pow(b - avgDailyReturn, 2), 0) / dailyReturns.length;
    const annualizedVolatility = Math.sqrt(variance) * Math.sqrt(252);
    const sharpeRatio = annualizedVolatility > 0 ? (annualizedReturn - 0.045) / annualizedVolatility : 0;
    const maxDrawdown = Math.min(0, ...dailySeries.map(d => d.drawdown));
    const calmarRatio = maxDrawdown !== 0 ? annualizedReturn / Math.abs(maxDrawdown) : 0;
    const bestPeriod = summaryPeriods.reduce((best, p) => (p.periodReturn > best.periodReturn ? p : best), summaryPeriods[0]);
    const worstPeriod = summaryPeriods.reduce((worst, p) => (p.periodReturn < worst.periodReturn ? p : worst), summaryPeriods[0]);

    const summary = {
      totalReturn,
      benchmarkReturn,
      excessReturn: totalReturn - benchmarkReturn,
      annualizedReturn,
      annualizedVolatility,
      sharpeRatio,
      maxDrawdown,
      calmarRatio,
      totalDays,
      regimeSwitches: regimePeriods.length - 1,
      bestRegimePeriod: bestPeriod.regime,
      worstRegimePeriod: worstPeriod.regime,
    };

    const [run] = await db.insert(backtestRunsTable).values({
      clientId,
      portfolioName: client.portfolioName,
      startDate: overallStart.toISOString().split("T")[0],
      endDate: overallEnd.toISOString().split("T")[0],
      initialValue,
      summary,
    }).returning();

    await db.insert(backtestRegimePeriodsTable).values(summaryPeriods.map(p => ({
      runId: run.id,
      regime: p.regime,
      startDate: p.startDate,
      endDate: p.endDate,
      days: p.days,
      periodReturn: p.periodReturn,
      benchmarkReturn: p.benchmarkReturn,
      excessReturn: p.excessReturn,
      confidenceScore: p.confidenceScore,
      explanation: p.explanation,
      allocation: p.allocation,
    })));

    await db.insert(backtestDayPointsTable).values(dailySeries.map(d => ({
      runId: run.id,
      date: d.date,
      portfolioValue: d.portfolioValue,
      benchmarkValue: d.benchmarkValue,
      regime: d.regime,
      dailyReturn: d.dailyReturn,
      benchmarkDailyReturn: d.benchmarkDailyReturn,
      drawdown: d.drawdown,
    })));

    await db.insert(backtestAllocationsTable).values(allocationHistory.map(a => ({
      runId: run.id,
      regime: a.regime,
      startDate: a.startDate,
      weights: a.weights,
    })));

    res.json({
      clientId,
      portfolioName: client.portfolioName,
      startDate: summaryPeriods[0].startDate,
      endDate: summaryPeriods[summaryPeriods.length - 1].endDate,
      initialValue,
      summary,
      regimePeriods: summaryPeriods,
      dailySeries,
      allocationHistory,
      runId: run.id,
    });
  } catch (err) {
    req.log.error({ err }, "Backtest failed");
    res.status(500).json({ error: "internal_error", message: "Backtest simulation failed" });
  }
});

export default router;
