import {
  useGetClientSummary,
  useGetClientHoldings,
  useGetClientOptimizations,
  useGetClientSignals,
  useRunOptimization,
  useUpsertClientHoldings,
  useDeleteClientHolding,
  useListEtfs,
  useUpdateClient,
  getGetClientSummaryQueryKey,
  getGetClientOptimizationsQueryKey,
  getGetClientHoldingsQueryKey,
  getGetClientSignalsQueryKey,
  getListEtfsQueryKey,
} from "@workspace/api-client-react";
import type { Etf } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { RegimeBadge, SignalBadge } from "@/components/ui/badges";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Play,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Activity,
  Settings2,
  Save,
  X,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { useState, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useRole } from "@/hooks/useRole";

export default function ClientDetail() {
  const params = useParams();
  const clientId = parseInt(params.clientId || "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: loadingSummary } = useGetClientSummary(clientId, { query: { enabled: !!clientId, queryKey: getGetClientSummaryQueryKey(clientId) } });
  const { data: holdings, isLoading: loadingHoldings } = useGetClientHoldings(clientId, { query: { enabled: !!clientId, queryKey: getGetClientHoldingsQueryKey(clientId) } });
  const { data: optimizations, isLoading: loadingOpt } = useGetClientOptimizations(clientId, { query: { enabled: !!clientId, queryKey: getGetClientOptimizationsQueryKey(clientId) } });
  const { data: signals, isLoading: loadingSignals } = useGetClientSignals(clientId, { query: { enabled: !!clientId, queryKey: getGetClientSignalsQueryKey(clientId) } });
  const { data: etfs } = useListEtfs({ query: { enabled: !!clientId, queryKey: getListEtfsQueryKey() } });

  const runOptMutation = useRunOptimization();
  const upsertHoldingsMutation = useUpsertClientHoldings();
  const deleteHoldingMutation = useDeleteClientHolding();

  const [editMode, setEditMode] = useState(false);
  const [editedHoldings, setEditedHoldings] = useState<Record<number, { shares: number; weight: number }>>({});
  const [newHoldings, setNewHoldings] = useState<{ id: number; etfId: number; ticker: string; etfName: string; shares: number; weight: number; marketValue: number }[]>([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedEtfId, setSelectedEtfId] = useState<string>("");
  const [nextNewId, setNextNewId] = useState(-1);

  const updateClientMutation = useUpdateClient();
  const { role } = useRole();

  const [settingsForm, setSettingsForm] = useState({
    portfolioName: "",
    riskProfile: "moderate",
    benchmark: "S&P 500",
    rebalanceThreshold: 0.05,
  });
  const [prefsForm, setPrefsForm] = useState({
    emailNotifications: true,
    emailDigest: false,
  });
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [digestLoading, setDigestLoading] = useState(false);
  const [testAlertLoading, setTestAlertLoading] = useState(false);
  const [settingsEmailEnabled, setSettingsEmailEnabled] = useState(false);

  useEffect(() => {
    if (summary?.client) {
      const c = summary.client as { portfolioName?: string; riskProfile?: string; benchmark?: string; rebalanceThreshold?: number };
      setSettingsForm({
        portfolioName: c.portfolioName ?? "",
        riskProfile: c.riskProfile ?? "moderate",
        benchmark: c.benchmark ?? "S&P 500",
        rebalanceThreshold: c.rebalanceThreshold ?? 0.05,
      });
    }
  }, [summary]);

  useEffect(() => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    fetch(`${base}/api/me/preferences`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { emailNotifications?: boolean; emailDigest?: boolean; emailEnabled?: boolean } | null) => {
        if (data) {
          setPrefsForm({ emailNotifications: data.emailNotifications ?? true, emailDigest: data.emailDigest ?? false });
          setSettingsEmailEnabled(data.emailEnabled ?? false);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveSettings = () => {
    if (!summary?.client) return;
    const c = summary.client as {
      fullName: string; email: string;
      riskAversionLambda?: number; reportFrequency?: string;
    };
    updateClientMutation.mutate({
      clientId,
      data: {
        fullName: c.fullName,
        email: c.email,
        riskAversionLambda: c.riskAversionLambda ?? 3.0,
        reportFrequency: c.reportFrequency ?? "monthly",
        portfolioName: settingsForm.portfolioName,
        riskProfile: settingsForm.riskProfile,
        benchmark: settingsForm.benchmark,
        rebalanceThreshold: settingsForm.rebalanceThreshold,
      },
    }, {
      onSuccess: () => {
        toast({ title: "Settings saved." });
        queryClient.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
      },
      onError: () => toast({ title: "Error saving settings", variant: "destructive" }),
    });
  };

  const handleSavePrefs = async () => {
    setPrefsSaving(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/me/preferences`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefsForm),
      });
      if (!res.ok) throw new Error("Failed to save preferences");
      toast({ title: "Notification preferences saved." });
    } catch {
      toast({ title: "Error saving preferences", variant: "destructive" });
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleSendDigest = async () => {
    setDigestLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/me/digest`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { message?: string };
        throw new Error(err.message ?? "Failed to send digest");
      }
      toast({ title: "Digest sent!", description: "Check your inbox." });
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed", variant: "destructive" });
    } finally {
      setDigestLoading(false);
    }
  };

  const handleTestAlert = async () => {
    setTestAlertLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/me/test-alert`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { message?: string };
        throw new Error(err.message ?? "Failed to send test alert");
      }
      toast({ title: "Test alert sent!", description: "Check your inbox." });
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed", variant: "destructive" });
    } finally {
      setTestAlertLoading(false);
    }
  };

  const handleRunOptimization = () => {
    runOptMutation.mutate({ clientId, data: { clientId } }, {
      onSuccess: () => {
        toast({ title: "Optimization started." });
        queryClient.invalidateQueries({ queryKey: getGetClientOptimizationsQueryKey(clientId) });
        queryClient.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
      },
      onError: () => toast({ title: "Error running optimization", variant: "destructive" })
    });
  };

  const handleEdit = () => {
    if (holdings) {
      const initial: Record<number, { shares: number; weight: number }> = {};
      holdings.forEach(h => {
        initial[h.id] = { shares: h.shares, weight: h.weight };
      });
      setEditedHoldings(initial);
      setNewHoldings([]);
      setNextNewId(-1);
      setEditMode(true);
    }
  };

  const handleCancel = () => {
    setEditMode(false);
    setEditedHoldings({});
    setNewHoldings([]);
    setNextNewId(-1);
  };

  const handleSave = () => {
    if (!holdings) return;

    const existingPayload = holdings
      .filter(h => !deletedIds.has(h.id))
      .map(h => ({
        etfId: h.etfId,
        shares: editedHoldings[h.id]?.shares ?? h.shares,
        marketValue: h.marketValue,
        weight: editedHoldings[h.id]?.weight ?? h.weight,
      }));

    const newPayload = newHoldings.map(h => ({
      etfId: h.etfId,
      shares: h.shares,
      marketValue: h.marketValue,
      weight: h.weight,
    }));

    const payload = [...existingPayload, ...newPayload];

    upsertHoldingsMutation.mutate(
      { clientId, data: payload },
      {
        onSuccess: () => {
          toast({ title: "Holdings updated successfully." });
          queryClient.invalidateQueries({ queryKey: getGetClientHoldingsQueryKey(clientId) });
          queryClient.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
          setEditMode(false);
          setEditedHoldings({});
          setNewHoldings([]);
          setNextNewId(-1);
          setDeletedIds(new Set());
        },
        onError: () => toast({ title: "Error updating holdings", variant: "destructive" }),
      }
    );
  };

  const handleHoldingChange = (id: number, field: 'shares' | 'weight', value: string) => {
    const num = parseFloat(value);
    if (isNaN(num)) return;
    setEditedHoldings(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: num },
    }));
  };

  const handleNewHoldingChange = (id: number, field: 'shares' | 'weight', value: string) => {
    const num = parseFloat(value);
    if (isNaN(num)) return;
    setNewHoldings(prev => prev.map(h => h.id === id ? { ...h, [field]: num } : h));
  };

  const [deletedIds, setDeletedIds] = useState<Set<number>>(new Set());

  const handleDeleteExisting = (id: number) => {
    deleteHoldingMutation.mutate(
      { clientId, holdingId: id },
      {
        onSuccess: () => {
          toast({ title: "Holding deleted." });
          queryClient.invalidateQueries({ queryKey: getGetClientHoldingsQueryKey(clientId) });
          queryClient.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
        },
        onError: () => toast({ title: "Error deleting holding", variant: "destructive" }),
      }
    );
  };

  const handleDeleteNew = (id: number) => {
    setNewHoldings(prev => prev.filter(h => h.id !== id));
  };

  const handleDeleteInEdit = (id: number) => {
    if (id > 0) {
      // Existing holding — mark for deletion and call API
      setDeletedIds(prev => new Set(prev).add(id));
      deleteHoldingMutation.mutate(
        { clientId, holdingId: id },
        {
          onSuccess: () => {
            toast({ title: "Holding deleted." });
          },
          onError: () => {
            toast({ title: "Error deleting holding", variant: "destructive" });
            setDeletedIds(prev => {
              const next = new Set(prev);
              next.delete(id);
              return next;
            });
          },
        }
      );
    } else {
      // New holding — remove from local state directly
      setNewHoldings(prev => prev.filter(h => h.id !== id));
    }
  };

  const handleAddHolding = () => {
    if (!selectedEtfId) return;
    const etfId = parseInt(selectedEtfId, 10);
    const etf = etfs?.find(e => e.id === etfId);
    if (!etf) return;

    const newHolding = {
      id: nextNewId,
      etfId: etf.id,
      ticker: etf.ticker,
      etfName: etf.name,
      shares: 0,
      weight: 0,
      marketValue: 0,
    };
    setNewHoldings(prev => [...prev, newHolding]);
    setNextNewId(prev => prev - 1);
    setSelectedEtfId("");
    setShowAddDialog(false);
  };

  const visibleHoldings = holdings?.filter(h => !deletedIds.has(h.id)) ?? [];
  const allDisplayRows = [...visibleHoldings, ...newHoldings];

  if (loadingSummary) return <div className="p-8"><Skeleton className="h-64 w-full" /></div>;
  if (!summary) return <div>Client not found</div>;

  const { client, latestPerformance, latestSignal, totalValue } = summary;
  const latestOpt = optimizations?.[0];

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
              <p className={cn("text-xs mt-1 flex items-center", latestPerformance.dailyReturn >= 0 ? "text-emerald-300" : "text-destructive")}>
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
                vs {client.benchmark}: {formatPercent(latestPerformance.benchmarkReturn ?? 0)}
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
          <TabsTrigger value="settings" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-12 px-6">Settings</TabsTrigger>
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
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium">Current Holdings</CardTitle>
              <div className="flex gap-2">
                {editMode ? (
                  <>
                    <Button size="sm" className="bg-[#FFCBE1] hover:bg-[#FFB0D4] text-[#261812] border-0" onClick={() => setShowAddDialog(true)}>
                      <Plus className="mr-1 h-4 w-4" /> Add to Portfolio
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleCancel}>
                      <X className="mr-1 h-4 w-4" /> Cancel
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={upsertHoldingsMutation.isPending}>
                      <Save className="mr-1 h-4 w-4" /> Save
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" onClick={handleEdit}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit Holdings
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticker</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="text-right">Shares</TableHead>
                    <TableHead className="text-right">Market Value</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead className="text-right w-16">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingHoldings ? (
                     <TableRow><TableCell colSpan={6} className="text-center"><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : allDisplayRows.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No holdings found.</TableCell></TableRow>
                  ) : (
                    allDisplayRows.map(h => {
                      const isNew = h.id < 0;
                      const isEditing = editMode;
                      const shares = isEditing
                        ? (isNew ? h.shares : (editedHoldings[h.id]?.shares ?? h.shares))
                        : h.shares;
                      const weight = isEditing
                        ? (isNew ? h.weight : (editedHoldings[h.id]?.weight ?? h.weight))
                        : h.weight;
                      return (
                        <TableRow key={h.id}>
                          <TableCell className="font-mono font-bold">{h.ticker}</TableCell>
                          <TableCell>{h.etfName}</TableCell>
                          <TableCell className="text-right font-mono">
                            {isEditing ? (
                              <Input
                                type="number"
                                step="0.01"
                                value={shares}
                                onChange={(e) => isNew
                                  ? handleNewHoldingChange(h.id, 'shares', e.target.value)
                                  : handleHoldingChange(h.id, 'shares', e.target.value)
                                }
                                className="w-24 h-7 text-right text-sm font-mono ml-auto"
                              />
                            ) : (
                              h.shares
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(h.marketValue)}</TableCell>
                          <TableCell className="text-right font-mono">
                            {isEditing ? (
                              <Input
                                type="number"
                                step="0.001"
                                min="0"
                                max="1"
                                value={weight}
                                onChange={(e) => isNew
                                  ? handleNewHoldingChange(h.id, 'weight', e.target.value)
                                  : handleHoldingChange(h.id, 'weight', e.target.value)
                                }
                                className="w-24 h-7 text-right text-sm font-mono ml-auto"
                              />
                            ) : (
                              formatPercent(h.weight)
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => isNew ? handleDeleteNew(h.id) : (editMode ? handleDeleteInEdit(h.id) : handleDeleteExisting(h.id))}
                              disabled={!isNew && editMode && deleteHoldingMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Add to Portfolio Dialog */}
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogContent className="sm:max-w-[420px]">
              <DialogHeader>
                <DialogTitle>Add to Portfolio</DialogTitle>
                <DialogDescription>
                  Select an ETF from the universe to add to this portfolio.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <Select value={selectedEtfId} onValueChange={setSelectedEtfId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an ETF" />
                  </SelectTrigger>
                  <SelectContent>
                    {etfs?.map((etf: Etf) => (
                      <SelectItem key={etf.id} value={String(etf.id)}>
                        {etf.ticker} — {etf.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => { setShowAddDialog(false); setSelectedEtfId(""); }}>
                    Cancel
                  </Button>
                  <Button
                    className="bg-[#FFCBE1] hover:bg-[#FFB0D4] text-[#261812] border-0"
                    onClick={handleAddHolding}
                    disabled={!selectedEtfId}
                  >
                    <Plus className="mr-1 h-4 w-4" /> Add
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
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
        <TabsContent value="settings" className="mt-6 space-y-6">
          {/* Portfolio Settings */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base">Portfolio Settings</CardTitle>
              <CardDescription>Update portfolio name, risk profile, and rebalancing parameters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="set-portfolioName">Portfolio Name</Label>
                  <Input
                    id="set-portfolioName"
                    value={settingsForm.portfolioName}
                    onChange={(e) => setSettingsForm((f) => ({ ...f, portfolioName: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-benchmark">Benchmark</Label>
                  <Input
                    id="set-benchmark"
                    value={settingsForm.benchmark}
                    onChange={(e) => setSettingsForm((f) => ({ ...f, benchmark: e.target.value }))}
                    placeholder="e.g. S&P 500"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-riskProfile">Risk Profile</Label>
                  <Select value={settingsForm.riskProfile} onValueChange={(v) => setSettingsForm((f) => ({ ...f, riskProfile: v }))}>
                    <SelectTrigger id="set-riskProfile" className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="very_conservative">Very Conservative</SelectItem>
                      <SelectItem value="conservative">Conservative</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="aggressive">Aggressive</SelectItem>
                      <SelectItem value="very_aggressive">Very Aggressive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-threshold">Rebalance Threshold (%)</Label>
                  <Input
                    id="set-threshold"
                    type="number"
                    min={0.01}
                    max={0.5}
                    step={0.01}
                    value={(settingsForm.rebalanceThreshold * 100).toFixed(1)}
                    onChange={(e) => setSettingsForm((f) => ({ ...f, rebalanceThreshold: parseFloat(e.target.value) / 100 || 0.05 }))}
                    className="h-9 font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">Minimum drift to trigger a rebalance signal</p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  className="bg-[#FF3D8F] hover:bg-[#E02E7A] text-white"
                  onClick={handleSaveSettings}
                  disabled={updateClientMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-1.5" />
                  {updateClientMutation.isPending ? "Saving…" : "Save Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Notification Preferences */}
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base">Notification Preferences</CardTitle>
              <CardDescription>
                Control how you receive alerts and digests.
                {!settingsEmailEnabled && (
                  <span className="ml-1 text-amber-500">⚠ Email not configured — set SMTP env vars to enable delivery.</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-border">
                <div>
                  <Label className="text-sm font-medium cursor-pointer">Rebalance Alerts</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Email me when a rebalancing recommendation is generated for this portfolio</p>
                </div>
                <Switch
                  checked={prefsForm.emailNotifications}
                  onCheckedChange={(v) => setPrefsForm((f) => ({ ...f, emailNotifications: v }))}
                />
              </div>
              <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-border">
                <div>
                  <Label className="text-sm font-medium cursor-pointer">Weekly News Digest</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Receive a curated weekly roundup of market-moving financial news</p>
                </div>
                <Switch
                  checked={prefsForm.emailDigest}
                  onCheckedChange={(v) => setPrefsForm((f) => ({ ...f, emailDigest: v }))}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={prefsSaving}
                  onClick={handleSavePrefs}
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {prefsSaving ? "Saving…" : "Save Preferences"}
                </Button>
                {prefsForm.emailDigest && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={digestLoading}
                    onClick={handleSendDigest}
                  >
                    {digestLoading ? "Sending…" : "Send Digest Now"}
                  </Button>
                )}
                {prefsForm.emailNotifications && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={testAlertLoading}
                    onClick={handleTestAlert}
                  >
                    {testAlertLoading ? "Sending…" : "Send Test Alert"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Admin only: Danger Zone */}
          {role === "admin" && (
            <Card className="bg-card border-destructive/30">
              <CardHeader>
                <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible actions for this portfolio.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Deleting this client will remove all holdings, signals, and optimization history permanently.
                </p>
                <Button variant="destructive" size="sm" disabled>
                  <Trash2 className="w-4 h-4 mr-1.5" />
                  Delete Client (contact admin)
                </Button>
              </CardContent>
            </Card>
          )}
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
