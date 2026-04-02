import { useListClients, getListClientsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/format";

export default function ClientsList() {
  const { data: clients, isLoading } = useListClients({ query: { queryKey: getListClientsQueryKey() } });
  const [search, setSearch] = useState("");

  const filteredClients = clients?.filter(c => 
    c.fullName.toLowerCase().includes(search.toLowerCase()) || 
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.portfolioName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
          <p className="text-muted-foreground">Manage portfolio clients and monitor drift.</p>
        </div>
        <Link href="/clients/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Add Client
          </Button>
        </Link>
      </div>

      <Card className="bg-card">
        <CardHeader className="pb-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search clients..." 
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
                  <TableHead>Name</TableHead>
                  <TableHead>Portfolio</TableHead>
                  <TableHead>Risk Profile</TableHead>
                  <TableHead className="text-right">AUM</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients?.map(client => (
                  <TableRow key={client.id} className="cursor-pointer group">
                    <TableCell className="font-medium">
                      <Link href={`/clients/${client.id}`} className="block hover:underline">
                        {client.fullName}
                      </Link>
                      <div className="text-xs text-muted-foreground">{client.email}</div>
                    </TableCell>
                    <TableCell>{client.portfolioName}</TableCell>
                    <TableCell className="uppercase tracking-wider text-xs">{client.riskProfile.replace('_', ' ')}</TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">
                      {/* We don't have AUM in the client list response easily accessible without summary, so just static/placeholder for now unless we change API. Assuming it's omitted or 0 */}
                      --
                    </TableCell>
                  </TableRow>
                ))}
                {filteredClients?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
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
