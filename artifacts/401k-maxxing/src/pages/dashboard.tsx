import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercent } from "@/lib/format";
import { RegimeBadge } from "@/components/ui/badges";
import { Activity, Users, DollarSign, AlertCircle, BarChart } from "lucide-react";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });

  if (isLoading) {
    return <div className="space-y-4">
      <Skeleton className="h-10 w-[200px]" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>;
  }

  if (!summary) return <div>Failed to load dashboard</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Platform Overview</h1>
          <p className="text-muted-foreground">System-wide metrics and current state.</p>
        </div>
        <div className="bg-card border border-border px-4 py-2 flex flex-col items-end rounded-xl shadow-sm">
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest mb-1">Current Regime</span>
          <div className="flex items-center gap-2">
            <RegimeBadge regime={summary.currentRegime} />
            <span className="text-xs font-mono text-muted-foreground">CONF: {formatPercent(summary.regimeConfidence)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total AUM</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight">{formatCurrency(summary.totalPortfolioValue)}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight">{summary.totalClients}</div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Signals</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-300" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight text-orange-300">{summary.pendingSignals}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires advisor attention</p>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Needs Rebalance</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tracking-tight">{summary.clientsNeedingRebalance}</div>
            <p className="text-xs text-muted-foreground mt-1">Drift threshold exceeded</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Risk Profile Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.clientsByRiskProfile.map(profile => (
                <div key={profile.riskProfile} className="flex items-center justify-between">
                  <span className="text-sm uppercase tracking-wider text-muted-foreground">{profile.riskProfile.replace('_', ' ')}</span>
                  <span className="font-mono text-sm">{profile.count} clients</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium">System Metrics</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Average Expected Sharpe</span>
                  <span className="font-mono text-sm text-emerald-300">{summary.avgSharpe.toFixed(2)}</span>
                </div>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
