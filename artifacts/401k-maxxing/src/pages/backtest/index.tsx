import { useState } from "react";
import { useRunBacktest, useListClients, getRunBacktestQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
  BarChart,
  Bar,
  Cell,
  Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Activity, BarChart2, ArrowUpRight, ArrowDownRight, FlaskConical } from "lucide-react";

const REGIME_COLORS: Record<string, string> = {
  bull_market:       "#86efac",
  bear_market:       "#fda4af",
  high_inflation:    "#fcd34d",
  recession:         "#f9a8d4",
  high_rates:        "#c4b5fd",
  rate_cuts:         "#93c5fd",
  geopolitical_risk: "#fdba74",
  neutral:           "#94a3b8",
};

const REGIME_LABELS: Record<string, string> = {
  bull_market:       "Bull Market",
  bear_market:       "Bear Market",
  high_inflation:    "High Inflation",
  recession:         "Recession",
  high_rates:        "High Rates",
  rate_cuts:         "Rate Cuts",
  geopolitical_risk: "Geopolitical Risk",
  neutral:           "Neutral",
};

function pct(v: number) {
  const formatted = (v * 100).toFixed(2);
  return `${v >= 0 ? "+" : ""}${formatted}%`;
}

function fmtCurrency(v: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
}

function MetricCard({
  label,
  value,
  sub,
  positive,
}: {
  label: string;
  value: string;
  sub?: string;
  positive?: boolean;
}) {
  return (
    <Card className="bg-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold font-mono tracking-tight ${positive === true ? "text-emerald-500" : positive === false ? "text-destructive" : ""}`}>
          {value}
        </div>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}


export default function BacktestPage() {
  const { data: clients, isLoading: loadingClients } = useListClients();
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);

  const { data: result, isLoading, isError } = useRunBacktest(
    selectedClientId ?? 0,
    { query: { enabled: !!selectedClientId, queryKey: getRunBacktestQueryKey(selectedClientId ?? 0) } }
  );

  // Find the "Backtest Demo Portfolio" client and auto-select it if no selection yet
  const demoClient = clients?.find(c => c.portfolioName === "All-Weather Regime-Aware");

  const handleClientChange = (val: string) => {
    setSelectedClientId(parseInt(val, 10));
  };

  const handleRunDemo = () => {
    if (demoClient) setSelectedClientId(demoClient.id);
  };

  // Thin the daily series for charting (every 3rd day to keep it snappy)
  const chartSeries = result?.dailySeries?.filter((_, i) => i % 3 === 0) ?? [];

  // Format for recharts
  const chartData = chartSeries.map(d => ({
    date: d.date,
    portfolio: Math.round(d.portfolioValue),
    benchmark: Math.round(d.benchmarkValue),
    regime: d.regime,
    drawdown: d.drawdown * 100,
  }));

  // Per-regime bar data
  const regimeData = result?.regimePeriods?.map(p => ({
    name: REGIME_LABELS[p.regime] ?? p.regime,
    portfolio: +(p.periodReturn * 100).toFixed(2),
    benchmark: +(p.benchmarkReturn * 100).toFixed(2),
    excess: +(p.excessReturn * 100).toFixed(2),
    regime: p.regime,
    days: p.days,
  })) ?? [];

  const s = result?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <FlaskConical className="w-7 h-7 text-primary" />
            Historical Backtest
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Simulate regime-aware portfolio performance across all historical regime periods
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!loadingClients && demoClient && !selectedClientId && (
            <Button onClick={handleRunDemo}>
              Run Demo Portfolio
            </Button>
          )}
        </div>
      </div>

      {/* Client Selector */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-base">Select Portfolio</CardTitle>
          <CardDescription>
            Choose any client portfolio to backtest across recorded regime history. The engine applies regime-optimal weights and simulates daily returns.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 items-end">
            {loadingClients ? (
              <Skeleton className="h-10 w-64" />
            ) : (
              <Select
                value={selectedClientId ? String(selectedClientId) : ""}
                onValueChange={handleClientChange}
              >
                <SelectTrigger className="w-72">
                  <SelectValue placeholder="Select a client portfolio..." />
                </SelectTrigger>
                <SelectContent>
                  {clients?.map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.fullName} — {c.portfolioName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {/* Error */}
      {isError && (
        <Card className="bg-card border-destructive/30">
          <CardContent className="py-8 text-center text-destructive">
            Failed to run backtest. Ensure the selected client has holdings data.
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {result && s && !isLoading && (
        <>
          {/* Summary header */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
            <Activity className="w-4 h-4" />
            <span>{result.portfolioName}</span>
            <span className="text-border">•</span>
            <span>{result.startDate} — {result.endDate}</span>
            <span className="text-border">•</span>
            <span>{s.totalDays} trading days</span>
            <span className="text-border">•</span>
            <span>{s.regimeSwitches} regime transitions</span>
          </div>

          {/* Key metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              label="Total Return"
              value={pct(s.totalReturn)}
              sub={`Benchmark: ${pct(s.benchmarkReturn)}`}
              positive={s.totalReturn >= 0}
            />
            <MetricCard
              label="Excess Return"
              value={pct(s.excessReturn)}
              sub={`vs S&P 500`}
              positive={s.excessReturn >= 0}
            />
            <MetricCard
              label="Sharpe Ratio"
              value={s.sharpeRatio.toFixed(2)}
              sub="Risk-free: 4.5%"
              positive={s.sharpeRatio >= 0.5}
            />
            <MetricCard
              label="Max Drawdown"
              value={pct(s.maxDrawdown)}
              sub={`Calmar: ${s.calmarRatio.toFixed(2)}`}
              positive={false}
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              label="Ann. Return"
              value={pct(s.annualizedReturn)}
              sub="Annualized"
              positive={s.annualizedReturn >= 0}
            />
            <MetricCard
              label="Ann. Volatility"
              value={pct(s.annualizedVolatility)}
              sub="Standard deviation"
            />
            <MetricCard
              label="Best Regime"
              value={REGIME_LABELS[s.bestRegimePeriod] ?? s.bestRegimePeriod}
              sub="Highest period return"
              positive={true}
            />
            <MetricCard
              label="Worst Regime"
              value={REGIME_LABELS[s.worstRegimePeriod] ?? s.worstRegimePeriod}
              sub="Lowest period return"
              positive={false}
            />
          </div>

          {/* Portfolio vs benchmark chart */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Portfolio Value vs Benchmark
              </CardTitle>
              <CardDescription>
                Simulated portfolio (regime-aware) vs S&P 500 benchmark over the full backtest window. Initial value: {fmtCurrency(result.initialValue)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="portGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="benchGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6b7280" stopOpacity={0.10} />
                        <stop offset="95%" stopColor="#6b7280" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: string) => v.slice(5)} // MM-DD
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                    />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", fontSize: 12 }}
                      itemStyle={{ color: "hsl(var(--foreground))" }}
                      formatter={(val: number) => fmtCurrency(val)}
                      labelFormatter={(label: string) => {
                        const d = chartData.find(x => x.date === label);
                        return `${label} — ${REGIME_LABELS[d?.regime ?? ""] ?? d?.regime ?? ""}`;
                      }}
                    />
                    <Area type="monotone" dataKey="portfolio" name="Portfolio" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#portGrad)" dot={false} />
                    <Area type="monotone" dataKey="benchmark" name="S&P 500" stroke="#6b7280" strokeWidth={1.5} strokeDasharray="4 2" fill="url(#benchGrad)" dot={false} />
                    <Legend />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Drawdown chart */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-destructive" />
                Drawdown Profile
              </CardTitle>
              <CardDescription>Peak-to-trough decline over the backtest period (%)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v: string) => v.slice(5)} interval="preserveStartEnd" />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v.toFixed(1)}%`} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", fontSize: 12 }}
                      itemStyle={{ color: "#ef4444" }}
                      formatter={(val: number) => [`${val.toFixed(2)}%`, "Drawdown"]}
                    />
                    <ReferenceLine y={0} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                    <Area type="monotone" dataKey="drawdown" stroke="#ef4444" strokeWidth={1.5} fill="url(#ddGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Per-regime return comparison */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4" />
                Return by Regime Period
              </CardTitle>
              <CardDescription>Portfolio vs benchmark performance in each regime phase</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regimeData} margin={{ top: 8, right: 16, left: 16, bottom: 0 }} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v.toFixed(1)}%`} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", fontSize: 12 }}
                      formatter={(val: number, name: string) => [`${val.toFixed(2)}%`, name === "portfolio" ? "Portfolio" : name === "benchmark" ? "S&P 500" : "Excess"]}
                    />
                    <ReferenceLine y={0} stroke="hsl(var(--border))" />
                    <Legend />
                    <Bar dataKey="portfolio" name="Portfolio" radius={[2, 2, 0, 0]}>
                      {regimeData.map((entry, index) => (
                        <Cell key={index} fill={REGIME_COLORS[entry.regime] ?? "#6b7280"} fillOpacity={0.85} />
                      ))}
                    </Bar>
                    <Bar dataKey="benchmark" name="S&P 500" fill="#6b7280" fillOpacity={0.4} radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Regime breakdown table */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Regime Period Breakdown</CardTitle>
              <CardDescription>Regime-optimal allocation and simulated returns for each historical period</CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Regime</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-center">Days</TableHead>
                  <TableHead className="text-right">Portfolio</TableHead>
                  <TableHead className="text-right">Benchmark</TableHead>
                  <TableHead className="text-right">Excess</TableHead>
                  <TableHead className="text-center">Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.regimePeriods.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{ backgroundColor: (REGIME_COLORS[p.regime] ?? "#6b7280") + "22", color: REGIME_COLORS[p.regime] ?? "#6b7280" }}
                      >
                        {REGIME_LABELS[p.regime] ?? p.regime}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.startDate} → {p.endDate}</TableCell>
                    <TableCell className="text-center font-mono text-sm">{p.days}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <span className={p.periodReturn >= 0 ? "text-emerald-500" : "text-destructive"}>
                        {p.periodReturn >= 0 ? <ArrowUpRight className="inline w-3 h-3" /> : <ArrowDownRight className="inline w-3 h-3" />}
                        {pct(p.periodReturn)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <span className={p.benchmarkReturn >= 0 ? "text-emerald-500/70" : "text-destructive/70"}>
                        {pct(p.benchmarkReturn)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      <span className={p.excessReturn >= 0 ? "text-emerald-500" : "text-destructive"}>
                        {pct(p.excessReturn)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-12 h-1.5 bg-accent rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${p.confidenceScore * 100}%`, backgroundColor: REGIME_COLORS[p.regime] ?? "#6b7280" }}
                          />
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">{(p.confidenceScore * 100).toFixed(0)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Allocation per regime */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Regime-Optimal Allocations</CardTitle>
              <CardDescription>Target weights applied for each regime phase based on client risk profile</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {result.allocationHistory.map((a, i) => (
                  <div key={i}>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{ backgroundColor: (REGIME_COLORS[a.regime] ?? "#6b7280") + "22", color: REGIME_COLORS[a.regime] ?? "#6b7280" }}
                      >
                        {REGIME_LABELS[a.regime] ?? a.regime}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">from {a.startDate}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {a.weights
                        .slice()
                        .sort((x, y) => y.weight - x.weight)
                        .map(w => (
                          <div
                            key={w.ticker}
                            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-accent"
                          >
                            <span className="font-bold">{w.ticker}</span>
                            <span className="text-muted-foreground">{(w.weight * 100).toFixed(0)}%</span>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Idle state */}
      {!selectedClientId && !isLoading && (
        <Card className="bg-card">
          <CardContent className="py-16 flex flex-col items-center text-center gap-4">
            <FlaskConical className="w-12 h-12 text-muted-foreground" />
            <div>
              <p className="font-medium text-lg">Select a portfolio to run the backtest</p>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                The engine replays historical regime periods, applies regime-optimal weights, and simulates daily returns with reproducible noise.
              </p>
            </div>
            {demoClient && (
              <Button onClick={handleRunDemo}>
                Run Backtest Demo Portfolio
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
