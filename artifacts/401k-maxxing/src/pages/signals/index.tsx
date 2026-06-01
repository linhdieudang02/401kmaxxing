import { useGetPendingSignals, getGetPendingSignalsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { SignalBadge } from "@/components/ui/badges";
import { formatDate } from "@/lib/format";
import { Link } from "wouter";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SignalsList() {
  const { data: signals, isLoading } = useGetPendingSignals({ query: { queryKey: getGetPendingSignalsQueryKey() } });

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-0.5">
            <div className="w-8 h-8 rounded-xl bg-[#FDE8C8] flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-[#E08030]" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Pending Signals</h1>
          </div>
          <p className="text-sm text-muted-foreground ml-10.5">Portfolios requiring attention or rebalancing.</p>
        </div>
        {signals && signals.length > 0 && (
          <div className="shrink-0 px-3 py-1.5 rounded-lg bg-orange-100 border border-orange-200 text-orange-700 text-xs font-medium">
            {signals.length} pending
          </div>
        )}
      </div>

      <Card className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pl-5">Date</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Client</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Portfolio</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Signal Type</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Summary</TableHead>
                  <TableHead className="pr-5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {signals?.map(({ signal, clientName, portfolioName }) => (
                  <TableRow key={signal.id} className="group hover:bg-muted/40 transition-colors border-b border-border/50 last:border-0">
                    <TableCell className="pl-5 py-3.5 font-mono text-xs text-muted-foreground">
                      {formatDate(signal.signalDate)}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{clientName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{portfolioName}</TableCell>
                    <TableCell>
                      <SignalBadge signalType={signal.signalType} />
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate text-muted-foreground" title={signal.summaryText ?? undefined}>
                      {signal.summaryText}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Link href={`/clients/${signal.clientId}`}>
                        <Button variant="ghost" size="sm" className="h-7 text-xs font-medium gap-1.5 text-muted-foreground hover:text-foreground">
                          Review <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {signals?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground text-sm">
                      No pending signals requiring action.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
