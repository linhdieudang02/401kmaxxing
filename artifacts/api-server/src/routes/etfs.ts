import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { etfsTable, insertEtfSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const CreateEtfBody = z.object({
  ticker: z.string(),
  name: z.string(),
  assetClass: z.string(),
  subAssetClass: z.string().optional(),
  expenseRatio: z.number().default(0),
  region: z.string().optional(),
  style: z.string().optional(),
  durationBucket: z.string().optional(),
  inflationSensitiveFlag: z.boolean().default(false),
  defensiveFlag: z.boolean().default(false),
});

const router: IRouter = Router();

const RISK_FREE_RATE = 0.045;

type RegimeKey = "bull_market" | "bear_market" | "high_inflation" | "recession" | "high_rates" | "rate_cuts" | "geopolitical_risk" | "neutral";

const REGIME_LABELS: Record<RegimeKey, string> = {
  bull_market: "Bull Market",
  bear_market: "Bear Market",
  high_inflation: "High Inflation",
  recession: "Recession",
  high_rates: "High Rates",
  rate_cuts: "Rate Cuts",
  geopolitical_risk: "Geopolitical Risk",
  neutral: "Neutral",
};

// Base expected return and volatility by asset class and regime
const BASE_REGIME_PROFILES: Record<string, Record<RegimeKey, { ret: number; vol: number }>> = {
  equity: {
    bull_market:      { ret: 0.19,  vol: 0.14 },
    bear_market:      { ret: -0.24, vol: 0.25 },
    high_inflation:   { ret: 0.04,  vol: 0.17 },
    recession:        { ret: -0.20, vol: 0.23 },
    high_rates:       { ret: 0.05,  vol: 0.15 },
    rate_cuts:        { ret: 0.16,  vol: 0.14 },
    geopolitical_risk:{ ret: -0.09, vol: 0.21 },
    neutral:          { ret: 0.10,  vol: 0.12 },
  },
  fixed_income: {
    bull_market:      { ret: 0.04,  vol: 0.04 },
    bear_market:      { ret: 0.07,  vol: 0.07 },
    high_inflation:   { ret: -0.06, vol: 0.08 },
    recession:        { ret: 0.08,  vol: 0.06 },
    high_rates:       { ret: -0.08, vol: 0.07 },
    rate_cuts:        { ret: 0.11,  vol: 0.06 },
    geopolitical_risk:{ ret: 0.04,  vol: 0.06 },
    neutral:          { ret: 0.05,  vol: 0.04 },
  },
  commodities: {
    bull_market:      { ret: 0.09,  vol: 0.18 },
    bear_market:      { ret: -0.11, vol: 0.22 },
    high_inflation:   { ret: 0.24,  vol: 0.20 },
    recession:        { ret: -0.16, vol: 0.24 },
    high_rates:       { ret: 0.07,  vol: 0.18 },
    rate_cuts:        { ret: 0.06,  vol: 0.16 },
    geopolitical_risk:{ ret: 0.14,  vol: 0.22 },
    neutral:          { ret: 0.05,  vol: 0.13 },
  },
  real_estate: {
    bull_market:      { ret: 0.13,  vol: 0.15 },
    bear_market:      { ret: -0.19, vol: 0.23 },
    high_inflation:   { ret: 0.10,  vol: 0.15 },
    recession:        { ret: -0.15, vol: 0.21 },
    high_rates:       { ret: -0.07, vol: 0.18 },
    rate_cuts:        { ret: 0.15,  vol: 0.15 },
    geopolitical_risk:{ ret: -0.07, vol: 0.17 },
    neutral:          { ret: 0.08,  vol: 0.13 },
  },
  alternatives: {
    bull_market:      { ret: 0.11,  vol: 0.13 },
    bear_market:      { ret: -0.08, vol: 0.16 },
    high_inflation:   { ret: 0.07,  vol: 0.13 },
    recession:        { ret: -0.05, vol: 0.13 },
    high_rates:       { ret: 0.05,  vol: 0.12 },
    rate_cuts:        { ret: 0.10,  vol: 0.12 },
    geopolitical_risk:{ ret: 0.03,  vol: 0.15 },
    neutral:          { ret: 0.07,  vol: 0.10 },
  },
  cash_equivalents: {
    bull_market:      { ret: 0.05,  vol: 0.01 },
    bear_market:      { ret: 0.05,  vol: 0.01 },
    high_inflation:   { ret: 0.04,  vol: 0.01 },
    recession:        { ret: 0.04,  vol: 0.01 },
    high_rates:       { ret: 0.06,  vol: 0.01 },
    rate_cuts:        { ret: 0.03,  vol: 0.01 },
    geopolitical_risk:{ ret: 0.05,  vol: 0.01 },
    neutral:          { ret: 0.05,  vol: 0.01 },
  },
};

// Fallback to equity if unknown
function resolveBaseClass(assetClass: string | null | undefined): string {
  const normalized = (assetClass ?? "").toLowerCase().replace(/[^a-z_]/g, "_");
  if (normalized.includes("fixed") || normalized.includes("bond") || normalized.includes("income")) return "fixed_income";
  if (normalized.includes("commodity") || normalized.includes("commodities")) return "commodities";
  if (normalized.includes("real_estate") || normalized.includes("reit")) return "real_estate";
  if (normalized.includes("alternative") || normalized.includes("multi") || normalized.includes("hedge")) return "alternatives";
  if (normalized.includes("cash") || normalized.includes("money_market") || normalized.includes("short_term")) return "cash_equivalents";
  return "equity";
}

// Adjustments applied on top of base profile
function applyAdjustments(
  profile: { ret: number; vol: number },
  regime: RegimeKey,
  etf: {
    style?: string | null;
    durationBucket?: string | null;
    inflationSensitiveFlag?: boolean | null;
    defensiveFlag?: boolean | null;
    region?: string | null;
    subAssetClass?: string | null;
  },
): { ret: number; vol: number } {
  let { ret, vol } = profile;

  // Style adjustments (equity growth vs value)
  const style = (etf.style ?? "").toLowerCase();
  if (style === "growth") {
    if (regime === "bull_market") { ret += 0.04; vol += 0.02; }
    if (regime === "bear_market") { ret -= 0.06; vol += 0.03; }
    if (regime === "high_rates")  { ret -= 0.04; vol += 0.02; }
    if (regime === "rate_cuts")   { ret += 0.03; }
  } else if (style === "value") {
    if (regime === "bull_market") { ret -= 0.02; }
    if (regime === "bear_market") { ret += 0.04; vol -= 0.02; }
    if (regime === "high_rates")  { ret += 0.02; }
    if (regime === "recession")   { ret += 0.03; }
  }

  // Duration adjustments (fixed income)
  const dur = (etf.durationBucket ?? "").toLowerCase();
  if (dur === "long") {
    if (regime === "high_rates")    { ret -= 0.06; vol += 0.03; }
    if (regime === "rate_cuts")     { ret += 0.06; vol += 0.02; }
    if (regime === "bear_market")   { ret += 0.03; }
    if (regime === "recession")     { ret += 0.03; }
    if (regime === "high_inflation"){ ret -= 0.04; }
  } else if (dur === "short") {
    if (regime === "high_rates")    { ret += 0.02; vol -= 0.01; }
    if (regime === "rate_cuts")     { ret -= 0.02; }
    if (regime === "high_inflation"){ ret += 0.01; }
  } else if (dur === "ultra_short" || dur === "ultra-short") {
    if (regime === "high_rates")    { ret += 0.03; vol -= 0.01; }
    if (regime === "rate_cuts")     { ret -= 0.01; }
  }

  // Inflation sensitive flag
  if (etf.inflationSensitiveFlag) {
    if (regime === "high_inflation")  { ret += 0.06; }
    if (regime === "geopolitical_risk"){ ret += 0.04; }
    if (regime === "high_rates")      { ret += 0.02; }
    if (regime === "bear_market")     { ret += 0.02; }
  }

  // Defensive flag
  if (etf.defensiveFlag) {
    if (regime === "bear_market")     { ret += 0.07; vol -= 0.05; }
    if (regime === "recession")       { ret += 0.06; vol -= 0.05; }
    if (regime === "geopolitical_risk"){ ret += 0.04; vol -= 0.03; }
    if (regime === "bull_market")     { ret -= 0.03; }
    if (regime === "rate_cuts")       { ret -= 0.02; }
  }

  // Region adjustments
  const region = (etf.region ?? "").toLowerCase();
  if (region.includes("emerging") || region.includes("em")) {
    vol += 0.04;
    if (regime === "bull_market")     { ret += 0.04; }
    if (regime === "bear_market")     { ret -= 0.06; }
    if (regime === "high_inflation")  { ret += 0.02; }
    if (regime === "geopolitical_risk"){ ret -= 0.05; vol += 0.03; }
  } else if (region.includes("international") || region.includes("global") || region.includes("world")) {
    vol += 0.02;
    if (regime === "geopolitical_risk"){ ret -= 0.03; vol += 0.02; }
    if (regime === "bull_market")     { ret += 0.01; }
  }

  // Sub-asset class: gold / precious metals
  const sub = (etf.subAssetClass ?? "").toLowerCase();
  if (sub.includes("gold") || sub.includes("precious")) {
    if (regime === "bear_market")     { ret += 0.08; vol -= 0.04; }
    if (regime === "high_inflation")  { ret += 0.10; }
    if (regime === "geopolitical_risk"){ ret += 0.12; vol -= 0.02; }
    if (regime === "recession")       { ret += 0.06; }
    if (regime === "bull_market")     { ret -= 0.04; }
  }

  // Clamp volatility floor
  vol = Math.max(vol, 0.005);
  return { ret, vol };
}

function regimeRole(
  regime: RegimeKey,
  baseClass: string,
  etf: { inflationSensitiveFlag?: boolean | null; defensiveFlag?: boolean | null; subAssetClass?: string | null },
): string {
  const sub = (etf.subAssetClass ?? "").toLowerCase();
  const isGold = sub.includes("gold") || sub.includes("precious");

  const roles: Record<string, Partial<Record<RegimeKey, string>>> = {
    equity: {
      bull_market:       "Core growth engine; benefits from rising earnings and risk appetite",
      bear_market:       "Faces headwinds from risk-off selloff and declining earnings",
      high_inflation:    "Mixed results; revenue can grow but margins compress under cost pressure",
      recession:         "Vulnerable to earnings contraction and investor de-risking",
      high_rates:        "Valuation pressure as discount rates rise, especially growth stocks",
      rate_cuts:         "Re-rates higher as lower discount rates boost equity valuations",
      geopolitical_risk: "Risk-off flows hurt sentiment; defensives outperform cyclicals",
      neutral:           "Steady compounder in balanced macro environment",
    },
    fixed_income: {
      bull_market:       "Provides stability and income as equities dominate returns",
      bear_market:       "Flight-to-quality flows; government bonds rally as equities sell off",
      high_inflation:    "Negative real yields erode purchasing power; TIPS offer protection",
      recession:         "Safe-haven demand drives price appreciation; credit spreads widen",
      high_rates:        "Price declines as yields rise; duration is the key risk factor",
      rate_cuts:         "Strong price appreciation as yields fall; longer duration leads",
      geopolitical_risk: "Treasuries act as safe haven; credit spreads may widen",
      neutral:           "Steady carry with low volatility; enhances portfolio diversification",
    },
    commodities: {
      bull_market:       "Industrial demand supports energy and metals in economic expansion",
      bear_market:       "Demand destruction weighs on industrial commodities",
      high_inflation:    "Primary inflation hedge; hard assets preserve purchasing power",
      recession:         "Demand collapse hits industrial commodities; energy falls sharply",
      high_rates:        "Dollar strength pressures commodity prices; energy less affected",
      rate_cuts:         "Dollar weakness and reflation expectations support commodity prices",
      geopolitical_risk: "Energy and gold spike on supply disruption and safe-haven demand",
      neutral:           "Range-bound with moderate carry from roll yield",
    },
    real_estate: {
      bull_market:       "Benefits from growth and income-seeking investors",
      bear_market:       "Forced selling and credit tightening impair valuations",
      high_inflation:    "Inflation pass-through via rent growth; property values rise",
      recession:         "Vacancy rates rise and cap rates compress; significant drawdowns",
      high_rates:        "Cap rate expansion reduces valuations; financing costs spike",
      rate_cuts:         "Financing eases; cap rate compression boosts valuations",
      geopolitical_risk: "Moderate stress; domestic exposure provides relative insulation",
      neutral:           "Income-generating with moderate capital appreciation potential",
    },
    alternatives: {
      bull_market:       "Diversified return streams; lags beta-heavy equity in strong uptrend",
      bear_market:       "Absolute-return strategies can preserve capital",
      high_inflation:    "Inflation-linked alternatives add real return protection",
      recession:         "Low-correlation strategies offset portfolio drawdown",
      high_rates:        "Floating-rate and arbitrage strategies benefit from higher rates",
      rate_cuts:         "Risk-on boosts multi-strategy returns",
      geopolitical_risk: "Diversification value; hedge fund strategies can go short",
      neutral:           "Uncorrelated alpha source in benign macro environment",
    },
    cash_equivalents: {
      bull_market:       "Opportunity cost drag; capital could be deployed in risky assets",
      bear_market:       "Capital preservation; provides dry powder for re-entry",
      high_inflation:    "Nominal return fails to keep pace with inflation; real return negative",
      recession:         "Safe, liquid store of value during economic contraction",
      high_rates:        "Attractive yield with minimal duration risk; best cash return in years",
      rate_cuts:         "Yield declines rapidly; reinvestment risk is key concern",
      geopolitical_risk: "Safety and liquidity are premium; low volatility is a feature",
      neutral:           "Steady income with near-zero volatility; modest but reliable return",
    },
  };

  if (isGold) {
    const goldRoles: Partial<Record<RegimeKey, string>> = {
      bear_market:       "Classic safe-haven; rallies on risk-off and dollar weakness",
      high_inflation:    "Primary inflation hedge; outperforms in high CPI environments",
      recession:         "Safe-haven demand; store of value during economic stress",
      geopolitical_risk: "Top beneficiary; uncertainty and conflict drive gold demand",
      high_rates:        "Headwinds from rising real rates and stronger dollar",
      bull_market:       "Opportunity cost drag vs. equities in risk-on environment",
      rate_cuts:         "Bullish: lower real yields and dollar weakness lift gold",
      neutral:           "Moderate store-of-value utility; limited upside in stable regimes",
    };
    return goldRoles[regime] ?? roles[baseClass]?.[regime] ?? "Moderate utility in this regime";
  }

  if (etf.defensiveFlag) {
    const defensiveOverrides: Partial<Record<RegimeKey, string>> = {
      bear_market:       "Defensive characteristics limit downside; income provides buffer",
      recession:         "Low-beta profile and stable dividends outperform in contraction",
      geopolitical_risk: "Risk-off flows favor defensives; lower beta is a feature",
    };
    return defensiveOverrides[regime] ?? roles[baseClass]?.[regime] ?? "Provides steady return";
  }

  return roles[baseClass]?.[regime] ?? "Moderate utility in this regime";
}

function sentimentLabel(ret: number): string {
  if (ret >= 0.15) return "Outperforms";
  if (ret >= 0.08) return "Positive";
  if (ret >= 0.02) return "Neutral";
  if (ret >= -0.05) return "Cautious";
  if (ret >= -0.12) return "Underperforms";
  return "Avoid";
}

const ALL_REGIMES: RegimeKey[] = [
  "bull_market", "bear_market", "high_inflation", "recession",
  "high_rates", "rate_cuts", "geopolitical_risk", "neutral",
];

function computeRegimePerformance(etf: ReturnType<typeof formatEtf>) {
  const baseClass = resolveBaseClass(etf.assetClass);
  const baseProfiles = BASE_REGIME_PROFILES[baseClass] ?? BASE_REGIME_PROFILES.equity;

  return ALL_REGIMES.map(regime => {
    const base = baseProfiles[regime];
    const adjusted = applyAdjustments(base, regime, etf);
    const sharpe = (adjusted.ret - RISK_FREE_RATE) / adjusted.vol;
    // Estimate max drawdown from vol using simple rule-of-thumb
    const maxDrawdown = adjusted.ret < 0
      ? adjusted.ret * 1.4 - adjusted.vol * 0.5
      : -(adjusted.vol * 0.6 * Math.max(0.3, 1 - adjusted.ret));

    return {
      regime,
      label: REGIME_LABELS[regime],
      expectedReturn: Math.round(adjusted.ret * 10000) / 10000,
      volatility: Math.round(adjusted.vol * 10000) / 10000,
      sharpeRatio: Math.round(sharpe * 1000) / 1000,
      maxDrawdown: Math.round(Math.max(maxDrawdown, -0.95) * 10000) / 10000,
      role: regimeRole(regime, baseClass, etf),
      sentiment: sentimentLabel(adjusted.ret),
    };
  });
}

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

router.get("/etfs/:etfId/regime-performance", async (req, res) => {
  try {
    const etfId = parseInt(req.params.etfId);
    const [etf] = await db.select().from(etfsTable).where(eq(etfsTable.id, etfId));
    if (!etf) {
      return res.status(404).json({ error: "not_found", message: "ETF not found" });
    }
    const formatted = formatEtf(etf);
    res.json({
      etfId: formatted.id,
      ticker: formatted.ticker,
      name: formatted.name,
      assetClass: formatted.assetClass,
      regimes: computeRegimePerformance(formatted),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to compute ETF regime performance");
    res.status(500).json({ error: "internal_error", message: "Failed to compute regime performance" });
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
