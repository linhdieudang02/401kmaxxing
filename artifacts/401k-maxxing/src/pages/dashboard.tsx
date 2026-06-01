import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercent } from "@/lib/format";
import { RegimeBadge } from "@/components/ui/badges";
import { Activity, Users, DollarSign, AlertCircle, TrendingUp, Shield } from "lucide-react";
import { Link } from "wouter";

const RISK_COLORS: Record<string, { dot: string; bar: string }> = {
  very_aggressive: { dot: "bg-rose-400", bar: "bg-rose-300" },
  aggressive:      { dot: "bg-orange-400", bar: "bg-orange-300" },
  moderate:        { dot: "bg-amber-400", bar: "bg-amber-300" },
  conservative:    { dot: "bg-emerald-400", bar: "bg-emerald-300" },
  very_conservative: { dot: "bg-sky-400", bar: "bg-sky-300" },
};

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  iconBg,
  iconColor,
  valueColor,
  href,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  valueColor?: string;
  href?: string;
}) {
  const inner = (
    <Card className="bg-card transition-all duration-200 hover:translate-y-[-1px]" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
      <CardContent className="pt-5 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">{label}</p>
            <p className={`text-2xl font-bold font-mono tracking-tight leading-none ${valueColor ?? "text-foreground"}`}>{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1.5">{sub}</p>}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!summary) return <div>Failed to load dashboard</div>;

  const maxCount = Math.max(...(summary.clientsByRiskProfile.map(p => p.count) ?? [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Platform Overview</h1>
          <p className="text-sm text-muted-foreground mt-0.5">System-wide metrics and current market state.</p>
        </div>
        <div className="bg-white border border-border px-4 py-2.5 flex flex-col items-end rounded-xl" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.06)" }}>
          <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-[0.14em] mb-1.5">Current Regime</span>
          <div className="flex items-center gap-2">
            <RegimeBadge regime={summary.currentRegime} />
            <span className="text-xs font-mono text-muted-foreground">CONF: {formatPercent(summary.regimeConfidence)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total AUM"
          value={formatCurrency(summary.totalPortfolioValue)}
          icon={DollarSign}
          iconBg="bg-[#D4E4F0]"
          iconColor="text-[#4A90C4]"
        />
        <StatCard
          label="Total Clients"
          value={summary.totalClients}
          sub={`${summary.clientsByRiskProfile.length} risk tiers`}
          icon={Users}
          iconBg="bg-[#D8EFDB]"
          iconColor="text-[#6BAA75]"
          href="/clients"
        />
        <StatCard
          label="Pending Signals"
          value={summary.pendingSignals}
          sub="Requires advisor attention"
          icon={AlertCircle}
          iconBg="bg-[#FDE8C8]"
          iconColor="text-[#E08030]"
          valueColor="text-orange-400"
          href="/signals"
        />
        <StatCard
          label="Needs Rebalance"
          value={summary.clientsNeedingRebalance}
          sub="Drift threshold exceeded"
          icon={Activity}
          iconBg="bg-[#FFCBE1]"
          iconColor="text-[#C45A8A]"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3 bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-muted-foreground" />
              Risk Profile Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.clientsByRiskProfile.map(profile => {
                const key = profile.riskProfile.toLowerCase();
                const colors = RISK_COLORS[key] ?? { dot: "bg-muted-foreground", bar: "bg-muted" };
                const pct = Math.round((profile.count / maxCount) * 100);
                return (
                  <div key={profile.riskProfile} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${colors.dot}`} />
                    <span className="text-sm text-foreground w-36 capitalize">{profile.riskProfile.replace(/_/g, ' ')}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${colors.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground w-14 text-right">{profile.count} {profile.count === 1 ? "client" : "clients"}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              System Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Avg. Expected Sharpe</span>
                <div className="flex items-end gap-1.5">
                  <span className="font-mono text-2xl font-bold text-emerald-500 leading-none">{summary.avgSharpe.toFixed(2)}</span>
                  <span className="text-xs text-muted-foreground mb-0.5">ratio</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${Math.min(100, (summary.avgSharpe / 2) * 100)}%` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">Target: &gt; 0.5</p>
              </div>
              <div className="border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Active portfolios</span>
                  <span className="font-mono text-xs font-semibold">{summary.totalClients}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
