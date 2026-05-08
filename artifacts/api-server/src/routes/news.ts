import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

interface RawNewsItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  source: string;
}

interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  summary: string;
  regimeTag: string;
  etfTags: string[];
  sentiment: "bullish" | "bearish" | "neutral";
}

interface EconomicEvent {
  id: string;
  date: string;
  time: string;
  event: string;
  importance: "low" | "medium" | "high";
  forecast: string | null;
  previous: string | null;
  actual: string | null;
  category: string;
  impactedRegimes: string[];
  impactedEtfs: string[];
}

// ─── Cache ────────────────────────────────────────────────────────────────────
const CACHE_TTL_MS = 15 * 60 * 1000;
let newsCache: { items: NewsItem[]; fetchedAt: number } | null = null;

// ─── RSS Sources ──────────────────────────────────────────────────────────────
const RSS_SOURCES = [
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml", name: "NYT Business" },
  { url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", name: "CNBC Markets" },
  { url: "https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines", name: "MarketWatch" },
  { url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664", name: "CNBC Economy" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Economy.xml", name: "NYT Economy" },
];

function extractTag(xml: string, tag: string): string {
  const cdataRe = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, "i");
  const plainRe = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const cd = xml.match(cdataRe);
  if (cd) return cd[1].trim();
  const pl = xml.match(plainRe);
  if (pl) return pl[1].replace(/<[^>]+>/g, "").trim();
  return "";
}

async function fetchRssFeed(url: string, sourceName: string): Promise<RawNewsItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; FinancialBot/1.0)" },
    });
    clearTimeout(timeout);
    if (!resp.ok) return [];
    const text = await resp.text();
    const items: RawNewsItem[] = [];
    const re = /<item>([\s\S]*?)<\/item>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null && items.length < 5) {
      const block = m[1];
      const title = extractTag(block, "title");
      const link = extractTag(block, "link") || extractTag(block, "guid");
      const description = extractTag(block, "description").slice(0, 300);
      const pubDate = extractTag(block, "pubDate");
      if (title && link) {
        items.push({ title, link, description, pubDate, source: sourceName });
      }
    }
    return items;
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

async function enrichWithAI(raw: RawNewsItem[]): Promise<NewsItem[]> {
  if (raw.length === 0) return [];

  const VALID_REGIMES = ["bull_market", "bear_market", "high_inflation", "recession", "high_rates", "rate_cuts", "geopolitical_risk", "neutral"];
  const VALID_ETFS = ["SPY", "QQQ", "AGG", "GLD", "TLT", "IEF", "SHY", "LQD", "HYG", "VTI", "EFA", "EEM", "VNQ", "IAU", "TIPS", "USO", "DJP", "XLU", "XLP", "XLK", "XLF", "XLE", "BIL", "GSG"];
  const VALID_SENTIMENTS = ["bullish", "bearish", "neutral"];

  const itemList = raw.map((item, i) =>
    `${i + 1}. [${item.source}] ${item.title}${item.description ? ` — ${item.description.slice(0, 150)}` : ""}`
  ).join("\n");

  const prompt = `You are a senior portfolio analyst at a macro hedge fund. Given these financial news headlines, analyze each one and return a JSON array.

Headlines:
${itemList}

Return a JSON array (one object per headline, same order) where each object has exactly:
- "summary": string — 2 crisp sentences on market impact and what it means for portfolio positioning
- "regimeTag": one of ${JSON.stringify(VALID_REGIMES)} — the regime this news most strongly signals
- "etfTags": string[] — 1-3 ETF tickers from ${JSON.stringify(VALID_ETFS)} most directly affected or relevant
- "sentiment": one of ["bullish", "bearish", "neutral"] — overall market sentiment signal

Return ONLY valid JSON array, no markdown, no explanation.`;

  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const content = resp.choices[0]?.message?.content ?? "[]";
    const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed: { summary?: string; regimeTag?: string; etfTags?: string[]; sentiment?: string }[] = JSON.parse(cleanContent);

    return raw.map((item, i) => {
      const ai = parsed[i] ?? {};
      const regimeTag = VALID_REGIMES.includes(ai.regimeTag ?? "") ? (ai.regimeTag ?? "neutral") : "neutral";
      const sentiment = VALID_SENTIMENTS.includes(ai.sentiment ?? "") ? (ai.sentiment as "bullish" | "bearish" | "neutral") : "neutral";
      const etfTags = Array.isArray(ai.etfTags)
        ? ai.etfTags.filter(t => VALID_ETFS.includes(t)).slice(0, 3)
        : [];

      return {
        id: `${i}-${Buffer.from(item.link).toString("base64").slice(-12)}`,
        title: item.title,
        source: item.source,
        url: item.link,
        publishedAt: item.pubDate || new Date().toUTCString(),
        summary: ai.summary ?? item.description.slice(0, 200),
        regimeTag,
        etfTags,
        sentiment,
      };
    });
  } catch {
    // AI failed — return raw items without enrichment
    return raw.map((item, i) => ({
      id: `${i}-${Buffer.from(item.link).toString("base64").slice(-12)}`,
      title: item.title,
      source: item.source,
      url: item.link,
      publishedAt: item.pubDate || new Date().toUTCString(),
      summary: item.description.slice(0, 200) || item.title,
      regimeTag: "neutral",
      etfTags: [],
      sentiment: "neutral" as const,
    }));
  }
}

// ─── Economic Calendar ────────────────────────────────────────────────────────
function buildEconomicCalendar(): EconomicEvent[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  // Generate the next ~30 days of events based on typical monthly schedule
  const events: Omit<EconomicEvent, "id">[] = [];

  const addEvent = (
    daysFromNow: number,
    time: string,
    event: string,
    importance: "low" | "medium" | "high",
    category: string,
    forecast: string | null,
    previous: string | null,
    actual: string | null,
    impactedRegimes: string[],
    impactedEtfs: string[],
  ) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysFromNow);
    events.push({
      date: d.toISOString().slice(0, 10),
      time,
      event,
      importance,
      forecast,
      previous,
      actual,
      category,
      impactedRegimes,
      impactedEtfs,
    });
  };

  // Past events (last 3 days, with actuals)
  addEvent(-3, "08:30", "Non-Farm Payrolls", "high", "Employment",
    "185K", "177K", "203K",
    ["bull_market", "recession", "rate_cuts"],
    ["SPY", "QQQ", "HYG"]);
  addEvent(-3, "08:30", "Unemployment Rate", "high", "Employment",
    "4.1%", "4.2%", "4.0%",
    ["bull_market", "recession"],
    ["SPY", "TLT"]);
  addEvent(-2, "15:00", "Consumer Credit", "medium", "Consumer",
    "$10.5B", "$9.0B", "$11.2B",
    ["bull_market", "recession"],
    ["XLY", "LQD"]);

  // Upcoming events (next 30 days)
  addEvent(1, "06:00", "Fed Governor Speech (Waller)", "medium", "Fed / Rates",
    null, null, null,
    ["high_rates", "rate_cuts"],
    ["TLT", "IEF", "SPY"]);
  addEvent(2, "08:30", "Initial Jobless Claims", "medium", "Employment",
    "218K", "211K", null,
    ["recession", "bull_market"],
    ["SPY", "HYG"]);
  addEvent(3, "10:00", "Wholesale Inventories", "low", "Trade",
    "0.3%", "0.2%", null,
    ["neutral", "recession"],
    ["VTI", "DJP"]);
  addEvent(5, "08:30", "Consumer Price Index (CPI)", "high", "Inflation",
    "3.2% YoY", "3.5% YoY", null,
    ["high_inflation", "rate_cuts", "high_rates"],
    ["TIPS", "GLD", "TLT", "SPY"]);
  addEvent(5, "08:30", "Core CPI", "high", "Inflation",
    "3.1% YoY", "3.3% YoY", null,
    ["high_inflation", "high_rates", "rate_cuts"],
    ["TIPS", "TLT", "IEF"]);
  addEvent(6, "08:30", "Producer Price Index (PPI)", "high", "Inflation",
    "2.4% YoY", "2.7% YoY", null,
    ["high_inflation", "rate_cuts"],
    ["GSG", "TIPS", "SPY"]);
  addEvent(7, "14:00", "FOMC Meeting Minutes", "high", "Fed / Rates",
    null, null, null,
    ["high_rates", "rate_cuts", "bull_market"],
    ["TLT", "SPY", "QQQ", "SHY"]);
  addEvent(9, "08:30", "Retail Sales MoM", "high", "Consumer",
    "0.4%", "0.7%", null,
    ["bull_market", "recession"],
    ["SPY", "XLY", "VTI"]);
  addEvent(9, "09:15", "Industrial Production MoM", "medium", "Manufacturing",
    "0.2%", "0.3%", null,
    ["bull_market", "recession"],
    ["XLI", "VTI"]);
  addEvent(10, "10:00", "Michigan Consumer Sentiment (Prelim)", "medium", "Consumer",
    "66.5", "65.0", null,
    ["bull_market", "recession"],
    ["SPY", "XLY"]);
  addEvent(12, "08:30", "Housing Starts", "medium", "Housing",
    "1.35M", "1.32M", null,
    ["high_rates", "rate_cuts"],
    ["VNQ", "XLF"]);
  addEvent(13, "08:30", "Building Permits", "medium", "Housing",
    "1.48M", "1.45M", null,
    ["high_rates", "rate_cuts"],
    ["VNQ"]);
  addEvent(14, "08:30", "Philadelphia Fed Manufacturing Survey", "medium", "Manufacturing",
    "-2.0", "-4.2", null,
    ["recession", "bull_market"],
    ["XLI", "SPY"]);
  addEvent(16, "08:30", "Current Account Balance", "low", "Trade",
    "-$225B", "-$210B", null,
    ["neutral", "geopolitical_risk"],
    ["EFA", "EEM"]);
  addEvent(19, "10:00", "Existing Home Sales", "medium", "Housing",
    "4.15M", "4.02M", null,
    ["high_rates", "rate_cuts"],
    ["VNQ", "XLF"]);
  addEvent(20, "10:00", "Leading Economic Indicators", "medium", "Economy",
    "-0.1%", "-0.3%", null,
    ["recession", "bull_market"],
    ["SPY", "TLT"]);
  addEvent(22, "08:30", "Durable Goods Orders", "high", "Manufacturing",
    "0.8%", "-1.2%", null,
    ["bull_market", "recession"],
    ["XLI", "SPY", "VTI"]);
  addEvent(23, "08:30", "GDP (Second Estimate) Q1", "high", "Growth",
    "2.1%", "2.4% (Adv)", null,
    ["bull_market", "recession", "rate_cuts"],
    ["SPY", "TLT", "HYG", "VTI"]);
  addEvent(24, "08:30", "Core PCE Price Index", "high", "Inflation",
    "2.7% YoY", "2.8% YoY", null,
    ["high_inflation", "rate_cuts", "high_rates"],
    ["TIPS", "TLT", "SPY"]);
  addEvent(25, "10:00", "Consumer Confidence (Conf. Board)", "medium", "Consumer",
    "98.5", "97.2", null,
    ["bull_market", "recession"],
    ["SPY", "XLY"]);
  addEvent(27, "09:45", "S&P Global Manufacturing PMI (Final)", "medium", "Manufacturing",
    "50.2", "50.7", null,
    ["bull_market", "recession"],
    ["XLI", "EFA"]);
  addEvent(28, "10:00", "ISM Manufacturing PMI", "high", "Manufacturing",
    "49.8", "49.0", null,
    ["bull_market", "recession", "rate_cuts"],
    ["XLI", "SPY", "TLT"]);
  addEvent(30, "08:30", "Non-Farm Payrolls (Next Month)", "high", "Employment",
    "170K", "203K", null,
    ["bull_market", "recession", "rate_cuts"],
    ["SPY", "QQQ", "HYG", "TLT"]);

  return events
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .map((e, i) => ({ ...e, id: `econ-${i}-${e.date}` }));
}

// ─── Routes ───────────────────────────────────────────────────────────────────

router.get("/news/feed", async (req, res) => {
  try {
    const now = Date.now();
    if (newsCache && now - newsCache.fetchedAt < CACHE_TTL_MS) {
      return res.json(newsCache.items);
    }

    // Fetch all RSS feeds in parallel
    const rawArrays = await Promise.all(
      RSS_SOURCES.map(s => fetchRssFeed(s.url, s.name))
    );
    const raw = rawArrays.flat().slice(0, 20); // Max 20 items to process

    if (raw.length === 0) {
      return res.json([]);
    }

    const enriched = await enrichWithAI(raw);
    newsCache = { items: enriched, fetchedAt: now };
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch news feed");
    res.status(500).json({ error: "internal_error", message: "Failed to fetch news feed" });
  }
});

router.get("/economic-calendar", async (req, res) => {
  try {
    res.json(buildEconomicCalendar());
  } catch (err) {
    req.log.error({ err }, "Failed to build economic calendar");
    res.status(500).json({ error: "internal_error", message: "Failed to build economic calendar" });
  }
});

export default router;
