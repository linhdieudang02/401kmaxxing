import { useListEtfs, getListEtfsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Link } from "wouter";
import { Search, ShieldAlert, TrendingUp, ChevronRight } from "lucide-react";
import { formatPercent } from "@/lib/format";

export default function EtfsList() {
  const { data: etfs, isLoading } = useListEtfs({ query: { queryKey: getListEtfsQueryKey() } });
  const [search, setSearch] = useState("");

  const filteredEtfs = etfs?.filter(e => 
    e.ticker.toLowerCase().includes(search.toLowerCase()) || 
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.assetClass.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">ETF Universe</h1>
        <p className="text-muted-foreground">Approved instruments for portfolio construction.</p>
      </div>

      <Card className="bg-card">
        <CardHeader className="pb-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search ticker, name, or class..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticker</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Asset Class</TableHead>
                  <TableHead>Expense Ratio</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEtfs?.map(etf => (
                  <TableRow key={etf.id} className="cursor-pointer hover:bg-muted/50 group">
                    <TableCell className="font-mono font-bold">
                      <Link href={`/etfs/${etf.id}`} className="block">
                        {etf.ticker}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/etfs/${etf.id}`} className="block hover:underline underline-offset-4">
                        {etf.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[10px] tracking-wider">
                        {etf.assetClass}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground">
                      {formatPercent(etf.expenseRatio, 3)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2 items-center">
                        {etf.inflationSensitiveFlag && (
                          <Tooltip text="Inflation Sensitive">
                            <TrendingUp className="h-4 w-4 text-amber-500" />
                          </Tooltip>
                        )}
                        {etf.defensiveFlag && (
                          <Tooltip text="Defensive">
                            <ShieldAlert className="h-4 w-4 text-emerald-500" />
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="w-8 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors">
                      <Link href={`/etfs/${etf.id}`}>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredEtfs?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                      No ETFs found.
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

// Simple local tooltip for table
function Tooltip({ children, text }: { children: React.ReactNode, text: string }) {
  return (
    <div className="group relative inline-block">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-popover text-popover-foreground text-xs px-2 py-1 rounded whitespace-nowrap z-50 border border-border">
        {text}
      </div>
    </div>
  );
}
