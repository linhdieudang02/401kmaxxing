import { useListRegimes, getListRegimesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RegimeBadge } from "@/components/ui/badges";
import { formatDate, formatPercent } from "@/lib/format";
import { Activity } from "lucide-react";

export default function RegimesList() {
  const { data: regimes, isLoading } = useListRegimes({ query: { queryKey: getListRegimesQueryKey() } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Market Regimes</h1>
        <p className="text-muted-foreground">Historical macroeconomic state classifications.</p>
      </div>

      <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full max-w-2xl mx-auto" />
            <Skeleton className="h-32 w-full max-w-2xl mx-auto" />
          </div>
        ) : (
          regimes?.map((regime, i) => (
            <div key={regime.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
              {/* Icon */}
              <div className="flex items-center justify-center w-10 h-10 rounded-full border border-border bg-card text-muted-foreground shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow">
                <Activity className="w-4 h-4" />
              </div>
              
              {/* Card */}
              <Card className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-card shadow-sm hover:border-primary/50 transition-colors">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <RegimeBadge regime={regime.primaryRegime} />
                  <span className="text-xs font-mono text-muted-foreground">{formatDate(regime.date)}</span>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{regime.explanation}</p>
                  <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
                    <div>
                      <span className="opacity-50">CONF:</span> <span className="text-foreground">{formatPercent(regime.confidenceScore)}</span>
                    </div>
                    {regime.secondaryRegime && (
                      <div>
                        <span className="opacity-50">SEC:</span> <span className="text-foreground uppercase">{regime.secondaryRegime}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))
        )}
        {regimes?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">No regime history available.</div>
        )}
      </div>
    </div>
  );
}
