import { useListClients, getListClientsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, Redirect } from "wouter";
import { useState } from "react";
import { Search, Plus, ArrowRight } from "lucide-react";
import { useRole } from "@/hooks/useRole";

const RISK_BADGE: Record<string, { label: string; className: string }> = {
  very_aggressive: { label: "Very Aggressive", className: "bg-rose-100 text-rose-700 border-rose-200" },
  aggressive:      { label: "Aggressive",      className: "bg-orange-100 text-orange-700 border-orange-200" },
  moderate:        { label: "Moderate",         className: "bg-amber-100 text-amber-700 border-amber-200" },
  conservative:    { label: "Conservative",     className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  very_conservative: { label: "Very Conservative", className: "bg-sky-100 text-sky-700 border-sky-200" },
};

function RiskBadge({ profile }: { profile: string }) {
  const config = RISK_BADGE[profile.toLowerCase()] ?? { label: profile, className: "bg-muted text-muted-foreground border-border" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${config.className}`}>
      {config.label}
    </span>
  );
}

function ClientInitials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const initials = (parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "");
  const colors = ["bg-[#D4E4F0] text-[#4A90C4]", "bg-[#D8EFDB] text-[#6BAA75]", "bg-[#FFCBE1] text-[#C45A8A]", "bg-[#FDE8C8] text-[#E08030]", "bg-[#E8E0F5] text-[#7B6BAA]", "bg-[#C8E8E5] text-[#4A8080]"];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${colors[idx]}`}>
      {initials.toUpperCase()}
    </div>
  );
}

export default function ClientsList() {
  const { role, myClient, isLoading: roleLoading } = useRole();
  const { data: clients, isLoading } = useListClients({ query: { queryKey: getListClientsQueryKey() } });
  const [search, setSearch] = useState("");

  // Client users are redirected to their own portfolio
  if (!roleLoading && role === "client") {
    if (myClient) return <Redirect to={`/clients/${myClient.clientId}`} />;
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <h2 className="text-xl font-bold text-foreground mb-2">No Portfolio Found</h2>
        <p className="text-muted-foreground text-sm max-w-sm">
          Your account isn't linked to a client portfolio yet. Please contact your advisor.
        </p>
      </div>
    );
  }

  const filteredClients = clients?.filter(c =>
    c.fullName.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.portfolioName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Clients</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage portfolio clients and monitor drift.</p>
        </div>
        {role === "admin" && (
          <Link href="/clients/new">
            <Button className="bg-[#FFCBE1] hover:bg-[#FFB0D4] text-[#261812] border-0 shadow-sm font-medium">
              <Plus className="mr-1.5 h-4 w-4" /> Add Client
            </Button>
          </Link>
        )}
      </div>

      <Card className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.04)" }}>
        <div className="px-5 pt-4 pb-2 border-b border-border">
          <div className="flex items-center gap-2 max-w-xs">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border-0 shadow-none bg-transparent px-0 focus-visible:ring-0 placeholder:text-muted-foreground/50"
            />
          </div>
        </div>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pl-5">Client</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Portfolio</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Risk Profile</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground text-right pr-5">AUM</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients?.map(client => (
                  <TableRow key={client.id} className="group cursor-pointer hover:bg-muted/40 transition-colors border-b border-border/50 last:border-0">
                    <TableCell className="pl-5 py-3.5">
                      <Link href={`/clients/${client.id}`} className="flex items-center gap-3">
                        <ClientInitials name={client.fullName} />
                        <div>
                          <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{client.fullName}</div>
                          <div className="text-xs text-muted-foreground">{client.email}</div>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{client.portfolioName}</TableCell>
                    <TableCell>
                      <RiskBadge profile={client.riskProfile} />
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-muted-foreground pr-5">—</TableCell>
                    <TableCell className="pr-3">
                      <Link href={`/clients/${client.id}`}>
                        <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredClients?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground text-sm">
                      No clients found.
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
