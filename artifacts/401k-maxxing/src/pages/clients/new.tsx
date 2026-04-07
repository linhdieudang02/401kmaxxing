import { useState } from "react";
import {
  useCreateClient,
  useUpsertClientHoldings,
  useListEtfs,
  getListClientsQueryKey,
} from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2, Check, ChevronRight, UserPlus, Briefcase } from "lucide-react";
import { Link } from "wouter";
import { twMerge } from "tailwind-merge";
import { clsx, type ClassValue } from "clsx";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Step 1 schema ────────────────────────────────────────────────────────────
const profileSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  portfolioName: z.string().min(2, "Portfolio name must be at least 2 characters."),
  riskProfile: z.enum(["conservative", "moderate", "aggressive", "very_aggressive"]),
  riskAversionLambda: z.coerce.number().min(0).max(10),
  rebalanceThreshold: z.coerce.number().min(0.01).max(0.20),
  benchmark: z.string().min(1, "Benchmark is required"),
  reportFrequency: z.enum(["weekly", "monthly", "quarterly"]),
});

// ─── Holdings row ────────────────────────────────────────────────────────────
interface HoldingRow {
  id: string;
  etfId: number | null;
  shares: string;
  marketValue: string;
}

function newRow(): HoldingRow {
  return { id: Math.random().toString(36).slice(2), etfId: null, shares: "", marketValue: "" };
}

// ─── Step indicator ────────────────────────────────────────────────────────────
function StepIndicator({ step }: { step: 1 | 2 }) {
  const steps = [
    { num: 1, label: "Client Profile", icon: UserPlus },
    { num: 2, label: "Portfolio Holdings", icon: Briefcase },
  ];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((s, i) => {
        const done = step > s.num;
        const active = step === s.num;
        const Icon = s.icon;
        return (
          <div key={s.num} className="flex items-center">
            <div className={cn(
              "flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-colors",
              active ? "text-foreground" : done ? "text-emerald-500" : "text-muted-foreground"
            )}>
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors",
                active ? "border-primary bg-primary/10 text-primary" :
                done ? "border-emerald-500 bg-emerald-500/10 text-emerald-500" :
                "border-border text-muted-foreground"
              )}>
                {done ? <Check className="w-3.5 h-3.5" /> : s.num}
              </div>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <ChevronRight className="w-4 h-4 text-border mx-1" />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function NewClient() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [createdClientId, setCreatedClientId] = useState<number | null>(null);
  const [rows, setRows] = useState<HoldingRow[]>([newRow()]);

  const createClient = useCreateClient();
  const upsertHoldings = useUpsertClientHoldings();
  const { data: etfs } = useListEtfs();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      email: "",
      portfolioName: "",
      riskProfile: "moderate",
      riskAversionLambda: 2.0,
      rebalanceThreshold: 0.05,
      benchmark: "SPY",
      reportFrequency: "monthly",
    },
  });

  // ── Step 1 submit ─────────────────────────────────────────────────────────
  function onProfileSubmit(values: z.infer<typeof profileSchema>) {
    createClient.mutate({ data: values }, {
      onSuccess: (client) => {
        queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() });
        setCreatedClientId(client.id);
        setStep(2);
      },
      onError: () => {
        toast({ title: "Error creating client", variant: "destructive" });
      },
    });
  }

  // ── Holdings row helpers ──────────────────────────────────────────────────
  function addRow() {
    setRows(r => [...r, newRow()]);
  }

  function removeRow(id: string) {
    setRows(r => r.filter(row => row.id !== id));
  }

  function updateRow(id: string, field: keyof HoldingRow, value: string | number | null) {
    setRows(r => r.map(row => row.id === id ? { ...row, [field]: value } : row));
  }

  // Auto-compute weight proportionally when market value changes
  function totalMarketValue() {
    return rows.reduce((sum, r) => sum + (parseFloat(r.marketValue) || 0), 0);
  }

  // ── Step 2 submit: save holdings ──────────────────────────────────────────
  function onHoldingsSubmit() {
    if (!createdClientId) return;

    const valid = rows.filter(r => r.etfId && parseFloat(r.shares) > 0 && parseFloat(r.marketValue) > 0);
    if (valid.length === 0) {
      // Skip holdings, go straight to client detail
      toast({ title: "Client created. No holdings added." });
      setLocation(`/clients/${createdClientId}`);
      return;
    }

    const total = valid.reduce((sum, r) => sum + parseFloat(r.marketValue), 0);
    const payload = valid.map(r => ({
      etfId: r.etfId!,
      shares: parseFloat(r.shares),
      marketValue: parseFloat(r.marketValue),
      weight: total > 0 ? parseFloat(r.marketValue) / total : 0,
    }));

    upsertHoldings.mutate({ clientId: createdClientId, data: payload }, {
      onSuccess: () => {
        toast({ title: "Holdings saved. Client onboarded successfully." });
        setLocation(`/clients/${createdClientId}`);
      },
      onError: () => {
        toast({ title: "Error saving holdings", variant: "destructive" });
      },
    });
  }

  function skipHoldings() {
    if (!createdClientId) return;
    toast({ title: "Client created. Holdings can be added later." });
    setLocation(`/clients/${createdClientId}`);
  }

  const total = totalMarketValue();

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/clients">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Client</h1>
          <p className="text-muted-foreground">Onboard a new portfolio management client.</p>
        </div>
      </div>

      <StepIndicator step={step} />

      {/* ── STEP 1: Profile ─────────────────────────────────────────────── */}
      {step === 1 && (
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Client Profile</CardTitle>
            <CardDescription>Enter the client's personal details and portfolio preferences.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onProfileSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl><Input placeholder="Jane Doe" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl><Input type="email" placeholder="jane@example.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="portfolioName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Portfolio Name</FormLabel>
                        <FormControl><Input placeholder="Core Retirement" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="riskProfile"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Risk Profile</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue placeholder="Select a risk profile" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="conservative">Conservative</SelectItem>
                            <SelectItem value="moderate">Moderate</SelectItem>
                            <SelectItem value="aggressive">Aggressive</SelectItem>
                            <SelectItem value="very_aggressive">Very Aggressive</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="riskAversionLambda"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Risk Aversion Lambda</FormLabel>
                        <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rebalanceThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Drift Threshold (e.g. 0.05)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="benchmark"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Benchmark Ticker</FormLabel>
                        <FormControl><Input placeholder="SPY" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="reportFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Report Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue placeholder="Select frequency" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={createClient.isPending}>
                    {createClient.isPending ? "Creating..." : "Continue to Holdings"}
                    <ChevronRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* ── STEP 2: Holdings ─────────────────────────────────────────────── */}
      {step === 2 && (
        <div className="space-y-4">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Initial Portfolio Holdings</CardTitle>
              <CardDescription>
                Add the client's existing ETF positions. Shares and market value are required per position. Weight is computed automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Holdings table */}
              <div className="rounded border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[220px]">ETF</TableHead>
                      <TableHead className="w-[130px]">Shares</TableHead>
                      <TableHead className="w-[160px]">Market Value ($)</TableHead>
                      <TableHead className="w-[90px] text-right">Weight</TableHead>
                      <TableHead className="w-[52px]" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => {
                      const mv = parseFloat(row.marketValue) || 0;
                      const weight = total > 0 ? (mv / total) * 100 : 0;
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="py-2">
                            <Select
                              value={row.etfId !== null ? String(row.etfId) : ""}
                              onValueChange={(v) => updateRow(row.id, "etfId", parseInt(v, 10))}
                            >
                              <SelectTrigger className="h-9 text-sm">
                                <SelectValue placeholder="Select ETF..." />
                              </SelectTrigger>
                              <SelectContent>
                                {etfs?.map(etf => (
                                  <SelectItem key={etf.id} value={String(etf.id)}>
                                    <span className="font-mono font-bold mr-2">{etf.ticker}</span>
                                    <span className="text-muted-foreground text-xs">{etf.name}</span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="py-2">
                            <Input
                              className="h-9 text-sm font-mono"
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={row.shares}
                              onChange={(e) => updateRow(row.id, "shares", e.target.value)}
                            />
                          </TableCell>
                          <TableCell className="py-2">
                            <Input
                              className="h-9 text-sm font-mono"
                              type="number"
                              min="0"
                              step="100"
                              placeholder="0.00"
                              value={row.marketValue}
                              onChange={(e) => updateRow(row.id, "marketValue", e.target.value)}
                            />
                          </TableCell>
                          <TableCell className="py-2 text-right font-mono text-sm text-muted-foreground">
                            {weight > 0 ? `${weight.toFixed(1)}%` : "—"}
                          </TableCell>
                          <TableCell className="py-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => removeRow(row.id)}
                              disabled={rows.length === 1}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Add row + total */}
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" onClick={addRow}>
                  <Plus className="w-4 h-4 mr-2" /> Add Position
                </Button>
                {total > 0 && (
                  <div className="text-sm font-mono text-muted-foreground">
                    Total Portfolio Value:{" "}
                    <span className="font-bold text-foreground">
                      {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(total)}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Action row */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={skipHoldings} className="text-muted-foreground">
              Skip for now
            </Button>
            <Button onClick={onHoldingsSubmit} disabled={upsertHoldings.isPending}>
              {upsertHoldings.isPending ? "Saving..." : "Save Holdings & Finish"}
              <Check className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
