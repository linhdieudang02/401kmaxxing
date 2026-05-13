import { useParams, Link } from "wouter";
import { useGetEtf, useGetEtfRegimePerformance } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShieldAlert, TrendingUp, Info } from "lucide-react";
import { formatPercent } from "@/lib/format";

const REGIME_ORDER = [
  "bull_market", "bear_market", "high_inflation", "recession",
  "high_rates", "rate_cuts", "geopolitical_risk", "neutral",
];

const REGIME_ICONS: Record<string, string> = {
  bull_market: "🐂",
  bear_market: "🐻",
  high_inflation: "🔥",
  recession: "📉",
  high_rates: "📈",
  rate_cuts: "✂️",
  geopolitical_risk: "🌐",
  neutral: "⚖️",
};

function sentimentColor(sentiment: string): string {
  switch (sentiment) {
    case "Outperforms":  return "text-emerald-300 bg-emerald-300/10 border-emerald-300/25";
    case "Positive":     return "text-green-300   bg-green-300/10   border-green-300/25";
    case "Neutral":      return "text-amber-200   bg-amber-200/10   border-amber-200/25";
    case "Cautious":     return "text-orange-300  bg-orange-300/10  border-orange-300/25";
    case "Underperforms":return "text-rose-300    bg-rose-300/10    border-rose-300/25";
    case "Avoid":        return "text-rose-400    bg-rose-400/10    border-rose-400/25";
    default:             return "text-muted-foreground bg-muted/30 border-border";
  }
}

function returnColor(ret: number): string {
  if (ret >= 0.12)  return "text-emerald-300";
  if (ret >= 0.04)  return "text-green-300";
  if (ret >= -0.02) return "text-amber-200";
  if (ret >= -0.10) return "text-orange-300";
  return "text-rose-300";
}

function ReturnBar({ value, max }: { value: number; max: number }) {
  const isPositive = value >= 0;
  const pct = Math.min(Math.abs(value) / max, 1) * 100;
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden flex">
        <div className="flex-1 flex justify-end">
          {!isPositive && (
            <div
              className="h-full rounded-full bg-rose-400/70 transition-all"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>
        <div className="w-px bg-border/60" />
        <div className="flex-1 flex justify-start">
          {isPositive && (
            <div
              className="h-full rounded-full bg-emerald-400/70 transition-all"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function assetClassLabel(ac: string | null | undefined): string {
  if (!ac) return "—";
  return ac.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export default function EtfDetail() {
  const params = useParams<{ etfId: string }>();
  const etfId = parseInt(params.etfId ?? "0");

  const { data: etf, isLoading: etfLoading } = useGetEtf(etfId);
  const { data: perf, isLoading: perfLoading } = useGetEtfRegimePerformance(etfId);

  const isLoading = etfLoading || perfLoading;

  const sortedRegimes = perf?.regimes
    ? [...perf.regimes].sort((a, b) => REGIME_ORDER.indexOf(a.regime) - REGIME_ORDER.indexOf(b.regime))
    : [];

  const maxAbsReturn = sortedRegimes.length
    ? Math.max(...sortedRegimes.map(r => Math.abs(r.expectedReturn)))
    : 0.25;

  return (
    <div className="space-y-6">
      {/* Back nav */}
      <div className="flex items-center gap-3">
        <Link href="/etfs">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground -ml-2">
            <ArrowLeft className="h-4 w-4" />
            ETF Universe
          </Button>
        </Link>
      </div>

      {/* Header */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-80" />
        </div>
      ) : etf ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-bold tracking-tight font-mono">{etf.ticker}</h1>
              {etf.activeStatus !== false && (
                <Badge className="bg-emerald-300/15 text-emerald-300 border-emerald-300/25 text-xs">Active</Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1 text-lg">{etf.name}</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Badge variant="outline" className="uppercase text-[10px] tracking-wider">
              {assetClassLabel(etf.assetClass)}
            </Badge>
            {etf.subAssetClass && (
              <Badge variant="outline" className="text-[10px] text-muted-foreground">
                {etf.subAssetClass}
              </Badge>
            )}
            {etf.style && (
              <Badge variant="outline" className="text-[10px] text-muted-foreground capitalize">
                {etf.style}
              </Badge>
            )}
            {etf.region && (
              <Badge variant="outline" className="text-[10px] text-muted-foreground">
                {etf.region}
              </Badge>
            )}
          </div>
        </div>
      ) : (
        <div className="text-muted-foreground">ETF not found.</div>
      )}

      {/* Meta row */}
      {!isLoading && etf && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="bg-card">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Expense Ratio</p>
              <p className="text-xl font-mono font-semibold">{formatPercent(etf.expenseRatio ?? 0, 3)}</p>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Duration</p>
              <p className="text-xl font-semibold capitalize">{etf.durationBucket ?? "—"}</p>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Flags</p>
              <div className="flex gap-2 mt-1">
                {etf.inflationSensitiveFlag && (
                  <span className="flex items-center gap-1 text-amber-300 text-sm">
                    <TrendingUp className="h-4 w-4" />Inflation
                  </span>
                )}
                {etf.defensiveFlag && (
                  <span className="flex items-center gap-1 text-emerald-300 text-sm">
                    <ShieldAlert className="h-4 w-4" />Defensive
                  </span>
                )}
                {!etf.inflationSensitiveFlag && !etf.defensiveFlag && (
                  <span className="text-muted-foreground text-sm">None</span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Best Regime</p>
              {sortedRegimes.length > 0 ? (() => {
                const best = [...sortedRegimes].sort((a, b) => b.expectedReturn - a.expectedReturn)[0];
                return (
                  <p className="text-sm font-semibold">
                    {REGIME_ICONS[best.regime]} {best.label}
                  </p>
                );
              })() : <span className="text-muted-foreground">—</span>}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Regime Performance Table */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Regime Performance Profile</CardTitle>
          <CardDescription>
            Expected returns, volatility, and behavior across all 8 market regimes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : sortedRegimes.length === 0 ? (
            <p className="text-muted-foreground text-sm py-6 text-center">No performance data available.</p>
          ) : (
            <div className="space-y-3">
              {sortedRegimes.map(r => (
                <div
                  key={r.regime}
                  className="rounded-lg border border-border/50 bg-background/40 p-4 hover:border-border/80 transition-colors"
                >
                  {/* Regime header row */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
                    <div className="flex items-center gap-2 min-w-[200px]">
                      <span className="text-xl">{REGIME_ICONS[r.regime]}</span>
                      <span className="font-semibold text-sm">{r.label}</span>
                    </div>
                    <div className="flex-1">
                      <ReturnBar value={r.expectedReturn} max={maxAbsReturn} />
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium tracking-wide border ${sentimentColor(r.sentiment)} ml-auto shrink-0`}
                    >
                      {r.sentiment}
                    </Badge>
                  </div>

                  {/* Metrics row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Exp. Return</p>
                      <p className={`text-base font-mono font-bold ${returnColor(r.expectedReturn)}`}>
                        {r.expectedReturn >= 0 ? "+" : ""}{formatPercent(r.expectedReturn)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Volatility</p>
                      <p className="text-base font-mono font-semibold">{formatPercent(r.volatility)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sharpe</p>
                      <p className={`text-base font-mono font-semibold ${r.sharpeRatio >= 0.5 ? "text-emerald-300" : r.sharpeRatio >= 0 ? "text-amber-200" : "text-rose-300"}`}>
                        {r.sharpeRatio.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Max Drawdown</p>
                      <p className="text-base font-mono font-semibold text-rose-300">
                        {formatPercent(r.maxDrawdown)}
                      </p>
                    </div>
                  </div>

                  {/* Role description */}
                  <div className="flex items-start gap-2 text-xs text-muted-foreground border-t border-border/40 pt-2 mt-1">
                    <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/60" />
                    <span>{r.role}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
