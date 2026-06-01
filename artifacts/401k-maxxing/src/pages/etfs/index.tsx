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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">ETF Universe</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Approved instruments for portfolio construction.</p>
      </div>

      <Card className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
        <div className="px-5 pt-4 pb-2 border-b border-border">
          <div className="flex items-center gap-2 max-w-xs">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Search ticker, name, or class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border-0 shadow-none bg-transparent px-0 focus-visible:ring-0 placeholder:text-muted-foreground/50"
            />
          </div>
        </div>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pl-5">Ticker</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Name</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Asset Class</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Expense Ratio</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Flags</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEtfs?.map(etf => (
                  <TableRow key={etf.id} className="cursor-pointer hover:bg-muted/40 group transition-colors border-b border-border/50 last:border-0">
                    <TableCell className="font-mono font-bold text-sm pl-5 py-3.5">
                      <Link href={`/etfs/${etf.id}`} className="block">
                        {etf.ticker}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">
                      <Link href={`/etfs/${etf.id}`} className="block hover:text-primary transition-colors">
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
