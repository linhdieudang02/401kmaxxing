import { useGetClientSummary, useGetClientHoldings, useGetClientOptimizations, useGetClientSignals, useRunOptimization, getGetClientSummaryQueryKey, getGetClientOptimizationsQueryKey, getGetClientHoldingsQueryKey, getGetClientSignalsQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { RegimeBadge, SignalBadge } from "@/components/ui/badges";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Play, ArrowRight, TrendingUp, TrendingDown, Activity, Settings2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function ClientDetail() {
  const params = useParams();
  const clientId = parseInt(params.clientId || "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: loadingSummary } = useGetClientSummary(clientId, { query: { enabled: !!clientId, queryKey: getGetClientSummaryQueryKey(clientId) } });
  const { data: holdings, isLoading: loadingHoldings } = useGetClientHoldings(clientId, { query: { enabled: !!clientId, queryKey: getGetClientHoldingsQueryKey(clientId) } });
  const { data: optimizations, isLoading: loadingOpt } = useGetClientOptimizations(clientId, { query: { enabled: !!clientId, queryKey: getGetClientOptimizationsQueryKey(clientId) } });
  const { data: signals, isLoading: loadingSignals } = useGetClientSignals(clientId, { query: { enabled: !!clientId, queryKey: getGetClientSignalsQueryKey(clientId) } });

  const runOptMutation = useRunOptimization();

  const handleRunOptimization = () => {
    runOptMutation.mutate({ data: { clientId } }, {
      onSuccess: () => {
        toast({ title: "Optimization started." });
        queryClient.invalidateQueries({ queryKey: getGetClientOptimizationsQueryKey(clientId) });
        queryClient.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
      },
      onError: () => toast({ title: "Error running optimization", variant: "destructive" })
    });
  };

  if (loadingSummary) return <div className="p-8"><Skeleton className="h-64 w-full" /></div>;
  if (!summary) return <div>Client not found</div>;

  const { client, latestPerformance, latestSignal, totalValue } = summary;
  const latestOpt = optimizations?.[0];

  // Dummy performance data for chart since API doesn't return full history easily right now
  const dummyChartData = [
    { date: 'Jan', val: totalValue * 0.9 },
    { date: 'Feb', val: totalValue * 0.92 },
    { date: 'Mar', val: totalValue * 0.95 },
    { date: 'Apr', val: totalValue * 0.94 },
    { date: 'May', val: totalValue * 0.98 },
    { date: 'Jun', val: totalValue * 1.0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Link href="/clients">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{client.fullName}</h1>
            <p className="text-muted-foreground flex items-center gap-2 text-sm mt-1">
              {client.portfolioName} <span className="text-border">•</span> <span className="uppercase font-mono text-[10px] tracking-wider bg-accent px-1.5 py-0.5 rounded text-accent-foreground">{client.riskProfile.replace('_', ' ')}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRunOptimization} disabled={runOptMutation.isPending}>
            <Settings2 className="mr-2 h-4 w-4" /> Run Optimization
          </Button>
        </div>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight">{formatCurrency(totalValue)}</div>
            {latestPerformance && (
              <p className={cn("text-xs mt-1 flex items-center", latestPerformance.dailyReturn >= 0 ? "text-emerald-500" : "text-destructive")}>
                {latestPerformance.dailyReturn >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                {formatPercent(latestPerformance.dailyReturn)} today
              </p>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">YTD Return</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight">
              {latestPerformance ? formatPercent(latestPerformance.cumulativeReturn) : '--'}
            </div>
            {latestPerformance && (
              <p className="text-xs mt-1 text-muted-foreground">
                vs {client.benchmark}: {formatPercent(latestPerformance.benchmarkReturn)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card md:col-span-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground">Latest Signal</CardTitle>
            {latestSignal && <SignalBadge signalType={latestSignal.signalType} />}
          </CardHeader>
          <CardContent>
            {latestSignal ? (
              <>
                <p className="text-sm font-medium">{latestSignal.summaryText}</p>
                <p className="text-xs text-muted-foreground font-mono mt-2">{formatDate(latestSignal.signalDate)} • Drift: {formatPercent(latestSignal.driftScore)}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No recent signals.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent h-12 p-0">
          <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-12 px-6">Overview</TabsTrigger>
          <TabsTrigger value="holdings" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-12 px-6">Holdings</TabsTrigger>
          <TabsTrigger value="optimization" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-12 px-6">Optimization</TabsTrigger>
          <TabsTrigger value="signals" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-12 px-6">Signal History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Performance Snapshot</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dummyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => `$${value/1000}k`}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Line type="monotone" dataKey="val" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="holdings" className="mt-6">
          <Card className="bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticker</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Shares</TableHead>
                  <TableHead className="text-right">Market Value</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingHoldings ? (
                   <TableRow><TableCell colSpan={5} className="text-center"><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                ) : holdings?.map(h => (
                  <TableRow key={h.id}>
                    <TableCell className="font-mono font-bold">{h.ticker}</TableCell>
                    <TableCell>{h.etfName}</TableCell>
                    <TableCell className="text-right font-mono">{h.shares}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(h.marketValue)}</TableCell>
                    <TableCell className="text-right font-mono">{formatPercent(h.weight)}</TableCell>
                  </TableRow>
                ))}
                {holdings?.length === 0 && (
                   <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No holdings found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="optimization" className="mt-6">
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Latest Optimization Targets</CardTitle>
                <CardDescription>
                  {latestOpt ? `Run Date: ${formatDate(latestOpt.runDate)}` : 'No optimizations run yet.'}
                </CardDescription>
              </div>
              {latestOpt && (
                <div className="flex gap-4 text-sm font-mono text-muted-foreground text-right">
                  <div><span className="block opacity-50 text-[10px] uppercase">Exp Return</span>{formatPercent(latestOpt.expectedReturn)}</div>
                  <div><span className="block opacity-50 text-[10px] uppercase">Volatility</span>{formatPercent(latestOpt.expectedVolatility)}</div>
                  <div><span className="block opacity-50 text-[10px] uppercase">Sharpe</span>{latestOpt.expectedSharpe.toFixed(2)}</div>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {latestOpt ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticker</TableHead>
                      <TableHead>Target Weight</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {latestOpt.weights.map(w => (
                      <TableRow key={w.etfId}>
                        <TableCell className="font-mono font-bold">{w.ticker}</TableCell>
                        <TableCell className="font-mono">{formatPercent(w.targetWeight)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <Activity className="w-12 h-12 text-muted mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No optimization data exists for this client.</p>
                  <Button onClick={handleRunOptimization} disabled={runOptMutation.isPending}>
                    Run First Optimization
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="signals" className="mt-6">
          <Card className="bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead className="text-right">Drift</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingSignals ? (
                  <TableRow><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                ) : signals?.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-sm">{formatDate(s.signalDate)}</TableCell>
                    <TableCell><SignalBadge signalType={s.signalType} /></TableCell>
                    <TableCell className="text-sm">{s.summaryText}</TableCell>
                    <TableCell className="text-right font-mono">{formatPercent(s.driftScore)}</TableCell>
                  </TableRow>
                ))}
                {signals?.length === 0 && (
                   <TableRow><TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No signals history.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Need to import cn
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
