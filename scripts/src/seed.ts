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
  backtestRunsTable,
  backtestRegimePeriodsTable,
  backtestDayPointsTable,
  backtestAllocationsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding 401k-Maxxing database...");

  // Clear existing data in dependency order
  await db.delete(backtestAllocationsTable);
  await db.delete(backtestDayPointsTable);
  await db.delete(backtestRegimePeriodsTable);
  await db.delete(backtestRunsTable);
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

  // ─── ETF Universe (from MSIM Exempt ETF List, May 2025) ──────────────────────
  const etfData = [
    // ── Core/legacy holdings (regime model uses these) ──
    { ticker: "SPY",  name: "SPDR S&P 500 ETF Trust",                        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0009, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "QQQ",  name: "Invesco QQQ Trust",                              assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0020, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "VTV",  name: "Vanguard Value ETF",                             assetClass: "Equity",       subAssetClass: "US Value",              expenseRatio: 0.0004, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWM",  name: "iShares Russell 2000 ETF",                       assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0019, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EFA",  name: "iShares MSCI EAFE ETF",                          assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0032, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EEM",  name: "iShares MSCI Emerging Markets ETF",              assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0069, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AGG",  name: "iShares Core U.S. Aggregate Bond ETF",           assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TLT",  name: "iShares 20+ Year Treasury Bond ETF",             assetClass: "Fixed Income", subAssetClass: "Long Duration",         expenseRatio: 0.0015, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TIPS", name: "iShares TIPS Bond ETF",                          assetClass: "Fixed Income", subAssetClass: "Inflation-Protected",   expenseRatio: 0.0019, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "GLD",  name: "SPDR Gold Trust",                                assetClass: "Commodity",    subAssetClass: "Gold",                  expenseRatio: 0.0040, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "VNQ",  name: "Vanguard Real Estate ETF",                       assetClass: "Real Estate",  subAssetClass: "REITs",                 expenseRatio: 0.0012, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "XLE",  name: "Energy Select Sector SPDR Fund",                 assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0009, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "SHY",  name: "iShares 1-3 Year Treasury Bond ETF",             assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0015, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BND",  name: "Vanguard Total Bond Market ETF",                 assetClass: "Fixed Income", subAssetClass: "Broad Market Bonds",    expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },

    // ── Morgan Stanley / Calvert / Eaton Vance / Parametric ──
    { ticker: "CDEI", name: "Calvert US Large-Cap DEI Index ETF",              assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0035, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CVIE", name: "Calvert International Responsible Index ETF",     assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0040, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CVLC", name: "Calvert US Large-Cap Core Responsible Index ETF", assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0017, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CVMC", name: "Calvert US Mid-Cap Core Responsible Index ETF",   assetClass: "Equity",       subAssetClass: "US Mid Cap",            expenseRatio: 0.0019, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CVSB", name: "Calvert Ultra-Short Investment Grade ETF",         assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0015, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "CVSE", name: "Calvert US Select Equity ETF",                    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0059, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EVHY", name: "Eaton Vance High Yield ETF",                      assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0032, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EVIM", name: "Eaton Vance Intermediate Municipal Income ETF",   assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0032, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EVLN", name: "Eaton Vance Floating-Rate ETF",                   assetClass: "Fixed Income", subAssetClass: "Floating Rate",         expenseRatio: 0.0032, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EVSB", name: "Eaton Vance Ultra-Short Income ETF",              assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0009, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EVSD", name: "Eaton Vance Short Duration Income ETF",           assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0018, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EVSM", name: "Eaton Vance Short Duration Municipal Income ETF", assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0018, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EVTR", name: "Eaton Vance Total Return Bond ETF",               assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0036, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EVYM", name: "Eaton Vance High Income Municipal ETF",           assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0032, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "PAPI", name: "Parametric Equity Premium Income ETF",            assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0029, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "PEPS", name: "Parametric Equity Plus ETF",                      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0020, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "PHEQ", name: "Parametric Hedged Equity ETF",                    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0029, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: true },

    // ── iShares / Blackrock (additional) ──
    { ticker: "AAXJ", name: "iShares MSCI All Country Asia ex Japan ETF",     assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0069, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ACWI", name: "iShares MSCI ACWI ETF",                          assetClass: "Equity",       subAssetClass: "Global Equity",         expenseRatio: 0.0032, region: "Global", style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ACWV", name: "iShares MSCI Global Min Vol Factor ETF",          assetClass: "Equity",       subAssetClass: "Global Equity",         expenseRatio: 0.0020, region: "Global", style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "ACWX", name: "iShares MSCI ACWI ex U.S. ETF",                  assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0032, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AIA",  name: "iShares Asia 50 ETF",                             assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0050, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AOA",  name: "iShares Core Aggressive Allocation ETF",          assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "Global", style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AOK",  name: "iShares Core Conservative Allocation ETF",        assetClass: "Fixed Income", subAssetClass: "Broad Market Bonds",    expenseRatio: 0.0015, region: "Global",                               inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "AOM",  name: "iShares Core Moderate Allocation ETF",            assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "Global", style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AOR",  name: "iShares Core Growth Allocation ETF",              assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BINC", name: "BlackRock Flexible Income ETF",                   assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0040, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "CMF",  name: "iShares California Muni Bond ETF",                assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0025, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "DGRO", name: "iShares Core Dividend Growth ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0008, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DSI",  name: "iShares MSCI KLD 400 Social ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0025, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EAGG", name: "iShares ESG Aware U.S. Aggregate Bond ETF",       assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0010, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EEMV", name: "iShares MSCI Emerging Markets Min Vol Factor ETF",assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0025, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EFAV", name: "iShares MSCI EAFE Min Vol Factor ETF",            assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0020, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EFG",  name: "iShares MSCI EAFE Growth ETF",                    assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0040, region: "Intl",  style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EFV",  name: "iShares MSCI EAFE Value ETF",                     assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0040, region: "Intl",  style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EMB",  name: "iShares JP Morgan USD Emerging Markets Bond ETF", assetClass: "Fixed Income", subAssetClass: "Emerging Market Bonds", expenseRatio: 0.0039, region: "EM",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EMXC", name: "iShares MSCI Emerging Markets ex China ETF",      assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0025, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ESGD", name: "iShares ESG Aware MSCI EAFE ETF",                 assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0020, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ESGE", name: "iShares ESG Aware MSCI EM ETF",                   assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0025, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ESGU", name: "iShares ESG Aware MSCI USA ETF",                  assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ESML", name: "iShares ESG Aware MSCI USA Small-Cap ETF",        assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0017, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EUFN", name: "iShares MSCI Europe Financials ETF",              assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0048, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EWJ",  name: "iShares MSCI Japan ETF",                          assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0049, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EWZ",  name: "iShares MSCI Brazil ETF",                         assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0059, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "FALN", name: "iShares Fallen Angels USD Bond ETF",              assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0025, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "FLOT", name: "iShares Floating Rate Bond ETF",                  assetClass: "Fixed Income", subAssetClass: "Floating Rate",         expenseRatio: 0.0020, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "GOVT", name: "iShares U.S. Treasury Bond ETF",                  assetClass: "Fixed Income", subAssetClass: "US Treasuries",         expenseRatio: 0.0005, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "HDV",  name: "iShares Core High Dividend ETF",                  assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0008, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "HEFA", name: "iShares Currency Hedged MSCI EAFE ETF",           assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0035, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "HYG",  name: "iShares iBoxx USD High Yield Corporate Bond ETF", assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0049, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IBB",  name: "iShares Biotechnology ETF",                       assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0043, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ICLN", name: "iShares Global Clean Energy ETF",                 assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0041, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IDEV", name: "iShares Core MSCI International Developed Markets ETF", assetClass: "Equity", subAssetClass: "International Developed",expenseRatio: 0.0004, region: "Intl", style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IEF",  name: "iShares 7-10 Year Treasury Bond ETF",             assetClass: "Fixed Income", subAssetClass: "US Treasuries",         expenseRatio: 0.0015, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "IEFA", name: "iShares Core MSCI EAFE ETF",                      assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0007, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IEMG", name: "iShares Core MSCI Emerging Markets ETF",          assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0009, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IGIB", name: "iShares 5-10 Year Investment Grade Corporate Bond ETF", assetClass: "Fixed Income", subAssetClass: "Core Bonds", expenseRatio: 0.0006, region: "US", durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "IGSB", name: "iShares 1-5 Year Investment Grade Corporate Bond ETF", assetClass: "Fixed Income", subAssetClass: "Short Duration", expenseRatio: 0.0006, region: "US", durationBucket: "Short", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "IJH",  name: "iShares Core S&P Mid-Cap ETF",                    assetClass: "Equity",       subAssetClass: "US Mid Cap",            expenseRatio: 0.0005, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IJR",  name: "iShares Core S&P Small-Cap ETF",                  assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0006, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "INDA", name: "iShares MSCI India ETF",                          assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0065, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ITOT", name: "iShares Core S&P Total U.S. Stock Market ETF",    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0003, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IVV",  name: "iShares Core S&P 500 ETF",                        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0003, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IVW",  name: "iShares S&P 500 Growth ETF",                      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0018, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWB",  name: "iShares Russell 1000 ETF",                        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWD",  name: "iShares Russell 1000 Value ETF",                  assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0019, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWF",  name: "iShares Russell 1000 Growth ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0019, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWN",  name: "iShares Russell 2000 Value ETF",                  assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0024, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWO",  name: "iShares Russell 2000 Growth ETF",                 assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0024, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWR",  name: "iShares Russell Mid-Cap ETF",                     assetClass: "Equity",       subAssetClass: "US Mid Cap",            expenseRatio: 0.0019, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IWV",  name: "iShares Russell 3000 ETF",                        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0020, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IXN",  name: "iShares Global Tech ETF",                         assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0043, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "IXUS", name: "iShares Core MSCI Total International Stock ETF", assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0007, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "LQD",  name: "iShares iBoxx USD Investment Grade Corporate Bond ETF", assetClass: "Fixed Income", subAssetClass: "Core Bonds", expenseRatio: 0.0014, region: "US", durationBucket: "Long", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "MCHI", name: "iShares MSCI China ETF",                          assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0059, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "MUB",  name: "iShares National Muni Bond ETF",                  assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0007, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "MTUM", name: "iShares MSCI USA Momentum Factor ETF",            assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "NEAR", name: "BlackRock Short Duration Bond ETF",               assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0025, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "OEF",  name: "iShares S&P 100 ETF",                             assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0020, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "PFF",  name: "iShares Preferred and Income Securities ETF",     assetClass: "Fixed Income", subAssetClass: "Preferred Securities",  expenseRatio: 0.0046, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "QUAL", name: "iShares MSCI USA Quality Factor ETF",             assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "REET", name: "iShares Global REIT ETF",                         assetClass: "Real Estate",  subAssetClass: "REITs",                 expenseRatio: 0.0014, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "SCZ",  name: "iShares MSCI EAFE Small-Cap ETF",                 assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0040, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SGOV", name: "iShares 0-3 Month Treasury Bond ETF",             assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0007, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SHV",  name: "iShares Short Treasury Bond ETF",                 assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0015, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SHYG", name: "iShares 0-5 Year High Yield Corporate Bond ETF",  assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0030, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SOXX", name: "iShares Semiconductor ETF",                       assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0035, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "STIP", name: "iShares 0-5 Year TIPS Bond ETF",                  assetClass: "Fixed Income", subAssetClass: "Inflation-Protected",   expenseRatio: 0.0003, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "SUB",  name: "iShares Short-Term National Muni Bond ETF",       assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0007, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SUSA", name: "iShares MSCI USA ESG Select ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0025, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "TFLO", name: "iShares Treasury Floating Rate Bond ETF",         assetClass: "Fixed Income", subAssetClass: "Floating Rate",         expenseRatio: 0.0015, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TIP",  name: "iShares TIPS Bond ETF (TIP)",                     assetClass: "Fixed Income", subAssetClass: "Inflation-Protected",   expenseRatio: 0.0019, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "TLH",  name: "iShares 10-20 Year Treasury Bond ETF",            assetClass: "Fixed Income", subAssetClass: "Long Duration",         expenseRatio: 0.0015, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },

    // ── Vanguard (additional) ──
    { ticker: "BIV",  name: "Vanguard Intermediate-Term Bond ETF",             assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0040, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BLV",  name: "Vanguard Long-Term Bond ETF",                     assetClass: "Fixed Income", subAssetClass: "Long Duration",         expenseRatio: 0.0040, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BNDX", name: "Vanguard Total International Bond ETF",           assetClass: "Fixed Income", subAssetClass: "International Bonds",   expenseRatio: 0.0007, region: "Intl",  durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BSV",  name: "Vanguard Short-Term Bond ETF",                    assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0040, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "EDV",  name: "Vanguard Extended Duration Treasury ETF",          assetClass: "Fixed Income", subAssetClass: "Long Duration",         expenseRatio: 0.0006, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "ESGV", name: "Vanguard ESG U.S. Stock ETF",                     assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0009, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "MGK",  name: "Vanguard Mega Cap Growth ETF",                    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0007, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "MGV",  name: "Vanguard Mega Cap Value ETF",                     assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0007, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Invesco (additional) ──
    { ticker: "ANGL", name: "VanEck Fallen Angel High Yield Bond ETF",         assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0035, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BAB",  name: "Invesco Taxable Municipal Bond ETF",               assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0028, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BKLN", name: "Invesco Senior Loan ETF",                         assetClass: "Fixed Income", subAssetClass: "Floating Rate",         expenseRatio: 0.0065, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "RSP",  name: "Invesco S&P 500 Equal Weight ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0020, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPLV", name: "Invesco S&P 500 Low Volatility ETF",              assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0025, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: true },

    // ── JPMorgan BetaBuilders ──
    { ticker: "BBAG", name: "JPMorgan BetaBuilders U.S. Aggregate Bond ETF",   assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BBEU", name: "JPMorgan BetaBuilders Europe ETF",                assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0009, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BBIN", name: "JPMorgan BetaBuilders International Equity ETF",  assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0007, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BBJP", name: "JPMorgan BetaBuilders Japan ETF",                 assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0019, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BBMC", name: "JPMorgan BetaBuilders U.S. Mid Cap Equity ETF",   assetClass: "Equity",       subAssetClass: "US Mid Cap",            expenseRatio: 0.0007, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BBUS", name: "JPMorgan BetaBuilders U.S. Equity ETF",           assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0002, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── State Street / SPDR (additional) ──
    { ticker: "BIL",  name: "SPDR Bloomberg 1-3 Month T-Bill ETF",             assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0014, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BILS", name: "SPDR Bloomberg 3-12 Month T-Bill ETF",            assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0014, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "BWX",  name: "SPDR Bloomberg International Treasury Bond ETF",  assetClass: "Fixed Income", subAssetClass: "International Bonds",   expenseRatio: 0.0035, region: "Intl",  durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "DIA",  name: "SPDR Dow Jones Industrial Average ETF Trust",     assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0016, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "MDY",  name: "SPDR S&P MidCap 400 ETF Trust",                   assetClass: "Equity",       subAssetClass: "US Mid Cap",            expenseRatio: 0.0023, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SDY",  name: "SPDR S&P Dividend ETF",                           assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0035, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPAB", name: "SPDR Portfolio Aggregate Bond ETF",               assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SPDW", name: "SPDR Portfolio Developed World ex-US ETF",        assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0004, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPEM", name: "SPDR Portfolio Emerging Markets ETF",             assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0011, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPLG", name: "SPDR Portfolio S&P 500 ETF",                      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0002, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPTS", name: "SPDR Portfolio Short Term Treasury ETF",          assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0006, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SPTL", name: "SPDR Portfolio Long Term Treasury ETF",           assetClass: "Fixed Income", subAssetClass: "Long Duration",         expenseRatio: 0.0006, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: true },

    // ── Schwab ──
    { ticker: "SCHA", name: "Schwab U.S. Small-Cap ETF",                       assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0004, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHB", name: "Schwab U.S. Broad Market ETF",                    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0003, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHD", name: "Schwab U.S. Dividend Equity ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0006, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHE", name: "Schwab Emerging Markets Equity ETF",              assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0011, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHF", name: "Schwab International Equity ETF",                 assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0006, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHG", name: "Schwab U.S. Large-Cap Growth ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0004, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHO", name: "Schwab Short-Term U.S. Treasury ETF",             assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0003, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SCHP", name: "Schwab U.S. TIPS ETF",                            assetClass: "Fixed Income", subAssetClass: "Inflation-Protected",   expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "SCHV", name: "Schwab U.S. Large-Cap Value ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0004, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHX", name: "Schwab U.S. Large-Cap ETF",                       assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0003, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SCHZ", name: "Schwab U.S. Aggregate Bond ETF",                  assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0003, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },

    // ── ARK Invest ──
    { ticker: "ARKG", name: "ARK Genomic Revolution ETF",                      assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0075, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ARKK", name: "ARK Innovation ETF",                              assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0075, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ARKW", name: "ARK Next Generation Internet ETF",                assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0076, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Avantis ──
    { ticker: "AVDE", name: "Avantis International Equity ETF",                assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0023, region: "Intl",  style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVDV", name: "Avantis International Small Cap Value ETF",       assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0036, region: "Intl",  style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVEM", name: "Avantis Emerging Markets Equity ETF",             assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0033, region: "EM",    style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVLV", name: "Avantis U.S. Large Cap Value ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVSC", name: "Avantis U.S. Small Cap Equity ETF",               assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0025, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVUS", name: "Avantis U.S. Equity ETF",                         assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AVUV", name: "Avantis U.S. Small Cap Value ETF",                assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0025, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Dimensional ──
    { ticker: "DFAC", name: "Dimensional U.S. Core Equity 2 ETF",             assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0013, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFAE", name: "Dimensional Emerging Core Equity Market ETF",    assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0035, region: "EM",    style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFAI", name: "Dimensional International Core Equity Market ETF",assetClass: "Equity",      subAssetClass: "International Developed",expenseRatio: 0.0018, region: "Intl",  style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFAS", name: "Dimensional U.S. Small Cap ETF",                 assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0026, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFAT", name: "Dimensional U.S. Targeted Value ETF",            assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0028, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFAU", name: "Dimensional U.S. Core Equity Market ETF",        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0009, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFCF", name: "Dimensional Core Fixed Income ETF",              assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0013, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "DFEM", name: "Dimensional Emerging Markets Core Equity 2 ETF", assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0035, region: "EM",    style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFLV", name: "Dimensional US Large Cap Value ETF",             assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0022, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFSD", name: "Dimensional Short-Duration Fixed Income ETF",    assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0012, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "DFSV", name: "Dimensional US Small Cap Value ETF",             assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0031, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DFUS", name: "Dimensional U.S. Equity ETF",                    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0011, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── PIMCO ──
    { ticker: "BOND", name: "PIMCO Active Bond ETF",                           assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0055, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "MINT", name: "PIMCO Enhanced Short Maturity Active ETF",        assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0036, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "HYS",  name: "PIMCO 0-5 Year High Yield Corporate Bond Index ETF", assetClass: "Fixed Income", subAssetClass: "High Yield Bonds", expenseRatio: 0.0055, region: "US",   durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: false },

    // ── VanEck ──
    { ticker: "GDX",  name: "VanEck Gold Miners ETF",                          assetClass: "Commodity",    subAssetClass: "Precious Metals",       expenseRatio: 0.0051, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "GDXJ", name: "VanEck Junior Gold Miners ETF",                  assetClass: "Commodity",    subAssetClass: "Precious Metals",       expenseRatio: 0.0052, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "SMH",  name: "VanEck Semiconductor ETF",                        assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0035, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "MOAT", name: "VanEck Morningstar Wide Moat ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0046, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "HYD",  name: "VanEck High Yield Muni ETF",                      assetClass: "Fixed Income", subAssetClass: "Municipal Bonds",       expenseRatio: 0.0035, region: "US",    durationBucket: "Long",         inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "EMLC", name: "VanEck J.P. Morgan EM Local Currency Bond ETF",   assetClass: "Fixed Income", subAssetClass: "Emerging Market Bonds", expenseRatio: 0.0030, region: "EM",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },

    // ── WisdomTree ──
    { ticker: "DEM",  name: "WisdomTree Emerging Markets High Dividend Fund",  assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0063, region: "EM",    style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DGS",  name: "WisdomTree Emerging Markets SmallCap Dividend Fund",assetClass: "Equity",     subAssetClass: "Emerging Markets",      expenseRatio: 0.0063, region: "EM",    style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DHS",  name: "WisdomTree U.S. High Dividend Fund",              assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0038, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DXJ",  name: "WisdomTree Japan Hedged Equity Fund",             assetClass: "Equity",       subAssetClass: "International Developed",expenseRatio: 0.0048, region: "Intl",  style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DGRW", name: "WisdomTree US Quality Dividend Growth Fund",      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0028, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AGGY", name: "WisdomTree Yield Enhanced U.S. Aggregate Bond Fund", assetClass: "Fixed Income", subAssetClass: "Core Bonds", expenseRatio: 0.0012, region: "US", durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },

    // ── Global X ──
    { ticker: "AIQ",  name: "Global X Artificial Intelligence & Technology ETF", assetClass: "Equity",     subAssetClass: "US Tech",               expenseRatio: 0.0068, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "BOTZ", name: "Global X Robotics & Artificial Intelligence ETF", assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0068, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AMLP", name: "Alerian MLP ETF",                                 assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0087, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "COPX", name: "Global X Copper Miners ETF",                      assetClass: "Commodity",    subAssetClass: "Industrial Metals",     expenseRatio: 0.0065, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "QYLD", name: "Global X NASDAQ 100 Covered Call ETF",            assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0060, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "PAVE", name: "Global X U.S. Infrastructure Development ETF",    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0047, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Fidelity ──
    { ticker: "FBND", name: "Fidelity Total Bond ETF",                         assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0036, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "FDVV", name: "Fidelity High Dividend ETF",                      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "FENY", name: "Fidelity MSCI Energy Index ETF",                  assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0008, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "FTEC", name: "Fidelity MSCI Information Technology Index ETF",  assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0008, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Pacer ──
    { ticker: "ALTL", name: "Pacer Lunt Large Cap Alternator ETF",             assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0060, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CALF", name: "Pacer U.S. Small Cap Cash Cows 100 ETF",          assetClass: "Equity",       subAssetClass: "US Small Cap",          expenseRatio: 0.0059, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "COWZ", name: "Pacer U.S. Cash Cows 100 ETF",                   assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0049, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Capital Group ──
    { ticker: "CGCB", name: "Capital Group Core Bond ETF",                     assetClass: "Fixed Income", subAssetClass: "Core Bonds",            expenseRatio: 0.0033, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "CGDV", name: "Capital Group Dividend Value ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0033, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CGUS", name: "Capital Group Core Equity ETF",                   assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0033, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "CGGO", name: "Capital Group Global Growth Equity ETF",          assetClass: "Equity",       subAssetClass: "Global Equity",         expenseRatio: 0.0039, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },

    // ── Others ──
    { ticker: "BOXX", name: "Alpha Architect 1-3 Month Box ETF",               assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0020, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "NOBL", name: "ProShares S&P 500 Dividend Aristocrats ETF",      assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0035, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "DGRW", name: "WisdomTree US Quality Dividend Growth Fund (DGR)", assetClass: "Equity",      subAssetClass: "US Large Cap",          expenseRatio: 0.0028, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ICSH", name: "BlackRock Ultra Short-Term Bond ETF",             assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0008, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TAN",  name: "Invesco Solar ETF",                               assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0069, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "ASHR", name: "Xtrackers Harvest CSI 300 China A-Shares ETF",    assetClass: "Equity",       subAssetClass: "Emerging Markets",      expenseRatio: 0.0065, region: "EM",    style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "AMLP", name: "Alerian MLP ETF (AMLP)",                          assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0087, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "PBUS", name: "Invesco MSCI USA ETF",                            assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPYD", name: "SPDR Portfolio S&P 500 High Dividend ETF",        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0007, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPYG", name: "SPDR Portfolio S&P 500 Growth ETF",               assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0004, region: "US",     style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "SPYV", name: "SPDR Portfolio S&P 500 Value ETF",                assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0004, region: "US",     style: "Value",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "TBIL", name: "US Treasury 3 Month Bill ETF",                    assetClass: "Fixed Income", subAssetClass: "Short Duration",        expenseRatio: 0.0015, region: "US",    durationBucket: "Short",        inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "TIPX", name: "SPDR Bloomberg 1-10 Year TIPS ETF",               assetClass: "Fixed Income", subAssetClass: "Inflation-Protected",   expenseRatio: 0.0015, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: true,  defensiveFlag: true },
    { ticker: "HACK", name: "Amplify Cybersecurity ETF",                       assetClass: "Equity",       subAssetClass: "US Tech",               expenseRatio: 0.0060, region: "Global", style: "Growth", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "INFL", name: "Horizon Kinetics Inflation Beneficiaries ETF",    assetClass: "Commodity",    subAssetClass: "Commodities Broad",     expenseRatio: 0.0085, region: "Global",                               inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "OIH",  name: "VanEck Oil Services ETF",                         assetClass: "Equity",       subAssetClass: "Energy Sector",         expenseRatio: 0.0035, region: "US",                                   inflationSensitiveFlag: true,  defensiveFlag: false },
    { ticker: "PPA",  name: "Invesco Aerospace & Defense ETF",                 assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0060, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "GOVT", name: "iShares U.S. Treasury Bond ETF (GVT)",            assetClass: "Fixed Income", subAssetClass: "US Treasuries",         expenseRatio: 0.0005, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: true },
    { ticker: "SPHY", name: "SPDR Portfolio High Yield Bond ETF",              assetClass: "Fixed Income", subAssetClass: "High Yield Bonds",      expenseRatio: 0.0005, region: "US",    durationBucket: "Intermediate", inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "NACP", name: "iShares MSCI Global Min Vol Factor ETF (NAC)",    assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0040, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
    { ticker: "QUAL", name: "iShares MSCI USA Quality Factor ETF (QL)",        assetClass: "Equity",       subAssetClass: "US Large Cap",          expenseRatio: 0.0015, region: "US",     style: "Blend",  inflationSensitiveFlag: false, defensiveFlag: false },
  ];

  // Deduplicate by ticker
  const seenTickers = new Set<string>();
  const uniqueEtfs = etfData.filter(e => {
    if (seenTickers.has(e.ticker)) return false;
    seenTickers.add(e.ticker);
    return true;
  });

  const insertedEtfs = await db.insert(etfsTable).values(uniqueEtfs).returning();
  console.log(`Inserted ${insertedEtfs.length} ETFs`);

  const etfByTicker = new Map(insertedEtfs.map(e => [e.ticker, e]));

  // ─── Clients ────────────────────────────────────────────────────────────────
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

  // ─── Market Regimes ──────────────────────────────────────────────────────────
  const today = new Date();
  const regimeHistory = [
    { daysAgo: 90, regime: "bull_market",       confidence: 0.82, secondary: "low_rates",     explanation: "Strong equity momentum with Fed accommodation. Growth-oriented positioning recommended. Tech and small-cap driving outperformance." },
    { daysAgo: 60, regime: "high_rates",        confidence: 0.78, secondary: "bull_market",   explanation: "Fed tightening cycle in progress. Rate-sensitive sectors underperforming. Duration risk elevated in fixed income." },
    { daysAgo: 30, regime: "high_inflation",    confidence: 0.85, secondary: "high_rates",    explanation: "CPI running above 5%. Real assets and commodities outperforming. TIPS and gold offering meaningful protection." },
    { daysAgo: 7,  regime: "geopolitical_risk", confidence: 0.71, secondary: "high_inflation",explanation: "Elevated geopolitical uncertainty driving defensive rotation. Oil prices elevated. Flight to quality in Treasuries." },
    { daysAgo: 0,  regime: "rate_cuts",         confidence: 0.88, secondary: "bull_market",   explanation: "Fed pivoting toward rate cuts as inflation moderates. Duration extension attractive. Equity risk appetite returning with growth tilt." },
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

  // ─── Per-client config: holdings, signals, performance ───────────────────────
  const clientConfigs = [
    {
      client: insertedClients[0],
      holdings: [
        { ticker: "QQQ",  shares: 120, value: 52800, weight: 0.35 },
        { ticker: "SPY",  shares: 85,  value: 42500, weight: 0.28 },
        { ticker: "IWM",  shares: 200, value: 30000, weight: 0.20 },
        { ticker: "EEM",  shares: 300, value: 15000, weight: 0.10 },
        { ticker: "GLD",  shares: 50,  value: 10700, weight: 0.07 },
      ],
      allowedTickers: ["QQQ", "SPY", "IWM", "EEM", "EFA", "GLD", "VNQ", "XLE", "ARKK", "SOXX", "SMH", "AVUV"],
      signalType: "light_rebalance" as const,
    },
    {
      client: insertedClients[1],
      holdings: [
        { ticker: "SPY",  shares: 150, value: 75000, weight: 0.40 },
        { ticker: "AGG",  shares: 400, value: 42000, weight: 0.22 },
        { ticker: "EFA",  shares: 250, value: 27500, weight: 0.15 },
        { ticker: "BND",  shares: 300, value: 27000, weight: 0.14 },
        { ticker: "GLD",  shares: 80,  value: 17150, weight: 0.09 },
      ],
      allowedTickers: ["SPY", "VTV", "EFA", "AGG", "BND", "TLT", "GLD", "TIPS", "SCHD", "QUAL", "IEF"],
      signalType: "full_rebalance" as const,
    },
    {
      client: insertedClients[2],
      holdings: [
        { ticker: "AGG",  shares: 600, value: 63000, weight: 0.42 },
        { ticker: "BND",  shares: 500, value: 45000, weight: 0.30 },
        { ticker: "TIPS", shares: 300, value: 28500, weight: 0.19 },
        { ticker: "SHY",  shares: 150, value: 13500, weight: 0.09 },
      ],
      allowedTickers: ["AGG", "BND", "TIPS", "TLT", "SHY", "GLD", "SPY", "MINT", "ICSH", "SGOV", "MUB"],
      signalType: "no_action" as const,
    },
    {
      client: insertedClients[3],
      holdings: [
        { ticker: "SPY",  shares: 100, value: 50000, weight: 0.25 },
        { ticker: "XLE",  shares: 400, value: 40000, weight: 0.20 },
        { ticker: "GLD",  shares: 100, value: 21400, weight: 0.11 },
        { ticker: "TIPS", shares: 200, value: 19000, weight: 0.10 },
        { ticker: "VNQ",  shares: 350, value: 35000, weight: 0.17 },
        { ticker: "QQQ",  shares: 50,  value: 22000, weight: 0.11 },
        { ticker: "EEM",  shares: 200, value: 10000, weight: 0.05 },
      ],
      allowedTickers: ["SPY", "QQQ", "XLE", "GLD", "TIPS", "VNQ", "EEM", "EFA", "INFL", "AMLP", "OIH", "GDX"],
      signalType: "defensive_shift" as const,
    },
    {
      client: insertedClients[4],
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
    const todayStr = new Date().toISOString().split("T")[0];

    // Holdings
    const holdingValues = config.holdings.map(h => ({
      clientId,
      etfId: etfByTicker.get(h.ticker)!.id,
      shares: h.shares,
      marketValue: h.value,
      weight: h.weight,
      snapshotDate: todayStr,
    }));
    await db.insert(holdingsTable).values(holdingValues);

    // Allowed ETFs
    const allowedEtfValues = config.allowedTickers
      .filter(t => etfByTicker.has(t))
      .map(ticker => ({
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
      no_action:      `Portfolio is well-aligned with the optimal ${currentRegime.primaryRegime} allocation. No rebalancing needed at this time.`,
      light_rebalance:`Minor drift detected under ${currentRegime.primaryRegime} regime. Light rebalancing recommended to improve risk-adjusted returns.`,
      full_rebalance: `Significant deviation from optimal ${currentRegime.primaryRegime} allocation. Full rebalancing recommended to capture regime-specific alpha.`,
      defensive_shift:`Market regime transition detected. Defensive repositioning into low-volatility assets recommended to protect capital.`,
    };

    const [signal] = await db.insert(rebalanceSignalsTable).values({
      clientId,
      runId: optRun.id,
      signalType: config.signalType,
      driftScore,
      requiresAction: config.signalType !== "no_action",
      summaryText: summaries[config.signalType],
    }).returning();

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
        periodEnd: todayStr,
        emailStatus: "sent",
      },
      {
        clientId,
        reportType: "monthly_report",
        periodStart: (() => { const d = new Date(today); d.setMonth(d.getMonth() - 1); return d.toISOString().split("T")[0]; })(),
        periodEnd: todayStr,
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
