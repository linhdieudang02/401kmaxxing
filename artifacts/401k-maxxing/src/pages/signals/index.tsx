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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-orange-300 flex items-center gap-2">
          <AlertTriangle className="h-8 w-8" /> Pending Signals
        </h1>
        <p className="text-muted-foreground">Portfolios requiring attention or rebalancing due to regime shifts or drift.</p>
      </div>

      <Card className="bg-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Portfolio</TableHead>
                  <TableHead>Signal Type</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead className="pr-6 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {signals?.map(({ signal, clientName, portfolioName }) => (
                  <TableRow key={signal.id}>
                    <TableCell className="pl-6 font-mono text-xs text-muted-foreground">
                      {formatDate(signal.signalDate)}
                    </TableCell>
                    <TableCell className="font-medium">{clientName}</TableCell>
                    <TableCell>{portfolioName}</TableCell>
                    <TableCell>
                      <SignalBadge signalType={signal.signalType} />
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate text-muted-foreground" title={signal.summaryText}>
                      {signal.summaryText}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Link href={`/clients/${signal.clientId}`}>
                        <Button variant="ghost" size="sm" className="h-8">
                          Review <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {signals?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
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
