import { useListRegimes, useGetNewsFeed, useGetEconomicCalendar } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RegimeBadge } from "@/components/ui/badges";
import { formatDate, formatPercent } from "@/lib/format";
import {
  Activity, ExternalLink, TrendingUp, TrendingDown, Minus,
  Calendar, Newspaper, Clock, AlertTriangle,
} from "lucide-react";

// ─── Regime helpers ───────────────────────────────────────────────────────────
const REGIME_ICONS: Record<string, string> = {
  bull_market: "🐂", bear_market: "🐻", high_inflation: "🔥",
  recession: "📉", high_rates: "📈", rate_cuts: "✂️",
  geopolitical_risk: "🌐", neutral: "⚖️",
};

// ─── Sentiment helpers ────────────────────────────────────────────────────────
function SentimentIcon({ sentiment }: { sentiment: string }) {
  if (sentiment === "bullish") return <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />;
  if (sentiment === "bearish") return <TrendingDown className="h-3.5 w-3.5 text-rose-300" />;
  return <Minus className="h-3.5 w-3.5 text-amber-200" />;
}

function sentimentBadgeClass(s: string) {
  if (s === "bullish") return "text-emerald-300 bg-emerald-300/10 border-emerald-300/25";
  if (s === "bearish") return "text-rose-300 bg-rose-300/10 border-rose-300/25";
  return "text-amber-200 bg-amber-200/10 border-amber-200/25";
}

function importanceDot(importance: string) {
  if (importance === "high") return "bg-rose-400";
  if (importance === "medium") return "bg-amber-300";
  return "bg-slate-500";
}

function importanceLabel(importance: string) {
  if (importance === "high") return "text-rose-300";
  if (importance === "medium") return "text-amber-200";
  return "text-muted-foreground";
}

function relativeTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const diff = Date.now() - d.getTime();
    const hrs = Math.floor(diff / 3600000);
    if (hrs < 1) return "< 1h ago";
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  } catch {
    return "";
  }
}

function formatCalDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function isToday(dateStr: string): boolean {
  return dateStr === new Date().toISOString().slice(0, 10);
}

function isFuture(dateStr: string): boolean {
  return dateStr > new Date().toISOString().slice(0, 10);
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function NewsFeedPanel() {
  const { data: news, isLoading, isError } = useGetNewsFeed({ query: { queryKey: ["getNewsFeed"], staleTime: 10 * 60 * 1000 } });

  return (
    <Card className="bg-card flex flex-col min-h-0 h-full">
      <CardHeader className="pb-3 shrink-0">
        <div className="flex items-center gap-2">
          <Newspaper className="h-4 w-4 text-muted-foreground" />
          <CardTitle className="text-base">Market News</CardTitle>
          <Badge variant="outline" className="ml-auto text-[10px] text-emerald-300 border-emerald-300/30 bg-emerald-300/5">
            ● Live
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">AI-tagged headlines — regime signals &amp; ETF impact</p>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto min-h-0 space-y-3 pr-2">
        {isLoading && (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))
        )}
        {isError && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500/60" />
            Failed to load news. Check connection.
          </div>
        )}
        {!isLoading && !isError && news?.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">No news items available.</div>
        )}
        {news?.map(item => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg border border-border/40 bg-background/30 p-3 hover:border-border hover:bg-background/60 transition-all group"
          >
            {/* Header row */}
            <div className="flex items-start gap-2 mb-1.5">
              <SentimentIcon sentiment={item.sentiment} />
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider shrink-0">{item.source}</span>
              <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{relativeTime(item.publishedAt)}</span>
              <ExternalLink className="h-3 w-3 text-muted-foreground/40 group-hover:text-muted-foreground shrink-0 transition-colors" />
            </div>

            {/* Title */}
            <p className="text-sm font-semibold leading-snug mb-1.5 group-hover:text-primary transition-colors line-clamp-2">
              {item.title}
            </p>

            {/* AI Summary */}
            {item.summary && (
              <p className="text-xs text-muted-foreground leading-relaxed mb-2 line-clamp-2">
                {item.summary}
              </p>
            )}

            {/* Tags row */}
            <div className="flex flex-wrap gap-1.5 items-center">
              {/* Regime tag */}
              <Badge
                variant="outline"
                className="text-[9px] px-1.5 py-0 h-4 tracking-wide border-primary/30 text-primary bg-primary/5"
              >
                {REGIME_ICONS[item.regimeTag] ?? "⚖️"} {item.regimeTag.replace(/_/g, " ")}
              </Badge>
              {/* Sentiment */}
              <Badge
                variant="outline"
                className={`text-[9px] px-1.5 py-0 h-4 border ${sentimentBadgeClass(item.sentiment)}`}
              >
                {item.sentiment}
              </Badge>
              {/* ETF tags */}
              {item.etfTags?.map(ticker => (
                <Badge
                  key={ticker}
                  variant="outline"
                  className="text-[9px] px-1.5 py-0 h-4 font-mono text-sky-300 border-sky-300/30 bg-sky-300/5"
                >
                  {ticker}
                </Badge>
              ))}
            </div>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}

function EconomicCalendarPanel() {
  const { data: events, isLoading } = useGetEconomicCalendar({ query: { queryKey: ["getEconomicCalendar"], staleTime: 60 * 60 * 1000 } });
  const today = new Date().toISOString().slice(0, 10);

  // Group events by date
  const grouped: Record<string, typeof events> = {};
  events?.forEach(ev => {
    if (!grouped[ev.date]) grouped[ev.date] = [];
    grouped[ev.date]!.push(ev);
  });

  const dates = Object.keys(grouped).sort();

  return (
    <Card className="bg-card flex flex-col min-h-0 h-full">
      <CardHeader className="pb-3 shrink-0">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <CardTitle className="text-base">Economic Calendar</CardTitle>
        </div>
        <p className="text-xs text-muted-foreground">Key macro data releases &amp; Fed events</p>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-2">
        {isLoading && (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))
        )}
        {dates.map(date => {
          const dayEvents = grouped[date] ?? [];
          const past = !isFuture(date) && !isToday(date);
          return (
            <div key={date}>
              {/* Date header */}
              <div className={`flex items-center gap-2 mb-2 ${past ? "opacity-50" : ""}`}>
                <div className={`text-xs font-semibold px-2 py-0.5 rounded ${isToday(date) ? "bg-primary/20 text-primary" : "text-muted-foreground"}`}>
                  {isToday(date) ? "TODAY" : formatCalDate(date)}
                </div>
                <div className="flex-1 h-px bg-border/40" />
              </div>

              {/* Events for this date */}
              <div className={`space-y-1.5 ${past ? "opacity-60" : ""}`}>
                {dayEvents.map(ev => (
                  <div
                    key={ev.id}
                    className="rounded border border-border/30 bg-background/30 px-3 py-2 hover:border-border/60 transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      {/* Importance dot */}
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${importanceDot(ev.importance)}`} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className={`text-xs font-semibold ${importanceLabel(ev.importance)}`}>
                            {ev.event}
                          </span>
                          <span className="text-[10px] text-muted-foreground ml-auto flex items-center gap-1 shrink-0">
                            <Clock className="h-2.5 w-2.5" />{ev.time} ET
                          </span>
                        </div>

                        {/* Forecast / Previous / Actual */}
                        <div className="flex gap-3 text-[10px] font-mono mb-1.5">
                          {ev.actual !== null && ev.actual !== undefined ? (
                            <span className="text-emerald-400">ACT: {ev.actual}</span>
                          ) : ev.forecast ? (
                            <span className="text-muted-foreground">EST: {ev.forecast}</span>
                          ) : null}
                          {ev.previous && (
                            <span className="text-muted-foreground/60">PREV: {ev.previous}</span>
                          )}
                        </div>

                        {/* Impact tags */}
                        <div className="flex flex-wrap gap-1">
                          {ev.impactedRegimes?.slice(0, 2).map(r => (
                            <Badge
                              key={r}
                              variant="outline"
                              className="text-[9px] px-1 py-0 h-3.5 border-primary/20 text-primary/70 bg-primary/5"
                            >
                              {REGIME_ICONS[r]} {r.replace(/_/g, " ")}
                            </Badge>
                          ))}
                          {ev.impactedEtfs?.slice(0, 3).map(t => (
                            <Badge
                              key={t}
                              variant="outline"
                              className="text-[9px] px-1 py-0 h-3.5 font-mono text-sky-300/80 border-sky-300/20 bg-sky-300/5"
                            >
                              {t}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function RegimesPage() {
  const { data: regimes, isLoading } = useListRegimes();

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col gap-0 overflow-hidden">
      {/* Page header */}
      <div className="shrink-0 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Market Regimes</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Regime history · live news · economic calendar</p>
      </div>

      {/* Three-panel layout */}
      <div className="flex-1 grid grid-cols-[minmax(320px,2fr)_3fr] gap-4 min-h-0 overflow-hidden">

        {/* ── Left: Regime Timeline ── */}
        <div className="overflow-y-auto pr-1 space-y-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
            : regimes?.length === 0
              ? <div className="text-center py-12 text-muted-foreground">No regime history available.</div>
              : regimes?.map((regime, i) => (
                <div key={regime.id} className="relative pl-8">
                  {/* Timeline line */}
                  {i < (regimes?.length ?? 1) - 1 && (
                    <div className="absolute left-3.5 top-10 bottom-0 w-px bg-border/40" />
                  )}
                  {/* Icon */}
                  <div className="absolute left-0 top-4 flex items-center justify-center w-7 h-7 rounded-full border border-border bg-card shadow-sm text-sm">
                    {REGIME_ICONS[regime.primaryRegime] ?? <Activity className="w-3 h-3" />}
                  </div>
                  {/* Card */}
                  <Card className="bg-card hover:border-primary/40 transition-colors">
                    <CardHeader className="pb-2 pt-3 px-4 flex flex-row items-center justify-between space-y-0">
                      <RegimeBadge regime={regime.primaryRegime} />
                      <span className="text-xs font-mono text-muted-foreground">{formatDate(regime.date)}</span>
                    </CardHeader>
                    <CardContent className="px-4 pb-3">
                      <p className="text-xs text-muted-foreground leading-relaxed mb-2">{regime.explanation}</p>
                      <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
                        <div>
                          <span className="opacity-50">CONF:</span>{" "}
                          <span className="text-foreground">{formatPercent(regime.confidenceScore)}</span>
                        </div>
                        {regime.secondaryRegime && (
                          <div>
                            <span className="opacity-50">SEC:</span>{" "}
                            <span className="text-foreground uppercase">{regime.secondaryRegime.replace(/_/g, " ")}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))
          }
        </div>

        {/* ── Right: News + Calendar stacked ── */}
        <div className="grid grid-rows-2 gap-4 min-h-0 overflow-hidden">
          <NewsFeedPanel />
          <EconomicCalendarPanel />
        </div>
      </div>
    </div>
  );
}
