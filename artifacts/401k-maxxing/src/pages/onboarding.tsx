import { useState, useEffect } from "react";
import { useUser } from "@clerk/react";
import { Redirect, useLocation } from "wouter";
import { useRole } from "@/hooks/useRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import logoImg from "@assets/401kmaxxing_logo_1778636656737.png";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, Briefcase, Bell, TrendingUp } from "lucide-react";

type Step = 1 | 2 | 3;

const RISK_OPTIONS = [
  { value: "very_conservative", label: "Very Conservative", desc: "Capital preservation, minimal volatility", bg: "bg-sky-50 border-sky-200 hover:border-sky-400", active: "bg-sky-100 border-sky-500 ring-2 ring-sky-300", dot: "bg-sky-400" },
  { value: "conservative",      label: "Conservative",      desc: "Steady growth, low risk",               bg: "bg-emerald-50 border-emerald-200 hover:border-emerald-400", active: "bg-emerald-100 border-emerald-500 ring-2 ring-emerald-300", dot: "bg-emerald-400" },
  { value: "moderate",          label: "Moderate",           desc: "Balanced growth and protection",        bg: "bg-amber-50 border-amber-200 hover:border-amber-400", active: "bg-amber-100 border-amber-500 ring-2 ring-amber-300", dot: "bg-amber-400" },
  { value: "aggressive",        label: "Aggressive",         desc: "Growth-focused, higher volatility",     bg: "bg-orange-50 border-orange-200 hover:border-orange-400", active: "bg-orange-100 border-orange-500 ring-2 ring-orange-300", dot: "bg-orange-400" },
  { value: "very_aggressive",   label: "Very Aggressive",    desc: "Maximum growth, highest risk",          bg: "bg-rose-50 border-rose-200 hover:border-rose-400", active: "bg-rose-100 border-rose-500 ring-2 ring-rose-300", dot: "bg-rose-400" },
] as const;

const STEPS = [
  { label: "Your Info", icon: Briefcase },
  { label: "Risk Profile", icon: TrendingUp },
  { label: "Notifications", icon: Bell },
];

export default function OnboardingPage() {
  const { user, isLoaded } = useUser();
  const { role, myClient } = useRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();

  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    portfolioName: "",
    riskProfile: "moderate",
    emailNotifications: true,
    emailDigest: false,
  });

  useEffect(() => {
    if (user) {
      const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.emailAddresses[0]?.emailAddress?.split("@")[0] || "";
      setForm((f) => ({ ...f, fullName: f.fullName || name }));
    }
  }, [user]);

  if (!isLoaded) return null;
  if (!user) return <Redirect to="/sign-in" />;
  if (role === "admin") return <Redirect to="/dashboard" />;
  if (myClient) return <Redirect to={`/clients/${myClient.clientId}`} />;

  const email = user.primaryEmailAddress?.emailAddress ?? "";

  async function handleCreate() {
    setLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/me/portfolio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create portfolio");
      }
      const data = await res.json();
      await qc.invalidateQueries({ queryKey: ["me", "client"] });
      toast({ title: "Portfolio created!", description: `Welcome to ${form.portfolioName}` });
      setLocation(`/clients/${data.clientId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const canNext1 = form.fullName.trim().length > 1;
  const canNext2 = form.portfolioName.trim().length > 1;

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[hsl(255_35%_97%)] p-4">
      {/* Logo */}
      <div className="flex items-center gap-2.5 mb-8">
        <div className="w-9 h-9 rounded-xl overflow-hidden shadow-md">
          <img src={logoImg} alt="401k-Maxxing" className="w-9 h-9 object-cover" />
        </div>
        <span className="font-extrabold text-lg text-[#1C0F2E] tracking-tight">401k-Maxxing</span>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => {
          const idx = i + 1;
          const done = step > idx;
          const active = step === idx;
          return (
            <div key={s.label} className="flex items-center gap-1">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all
                ${active ? "bg-[#FF3D8F] text-white shadow-sm" : done ? "bg-[#FF3D8F]/20 text-[#FF3D8F]" : "bg-white/80 text-muted-foreground border border-border"}`}>
                {done ? <Check className="w-3 h-3" /> : <span>{idx}</span>}
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && <div className="w-6 h-px bg-border" />}
            </div>
          );
        })}
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-lg border border-border w-full max-w-md p-8 space-y-6">
        {/* ─── Step 1 ─── */}
        {step === 1 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-[#1C0F2E] tracking-tight">Welcome!</h1>
              <p className="text-muted-foreground text-sm mt-1">Let's set up your retirement portfolio. First, tell us about yourself.</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="Jane Smith"
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={email} readOnly className="h-10 bg-muted/40 text-muted-foreground cursor-not-allowed" />
                <p className="text-[11px] text-muted-foreground">Linked from your Clerk account</p>
              </div>
            </div>
            <Button
              className="w-full bg-[#FF3D8F] hover:bg-[#E02E7A] text-white h-11"
              disabled={!canNext1}
              onClick={() => setStep(2)}
            >
              Continue <ChevronRight className="ml-1 w-4 h-4" />
            </Button>
          </>
        )}

        {/* ─── Step 2 ─── */}
        {step === 2 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-[#1C0F2E] tracking-tight">Your Portfolio</h1>
              <p className="text-muted-foreground text-sm mt-1">Name your portfolio and select your risk tolerance.</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="portfolioName">Portfolio Name</Label>
                <Input
                  id="portfolioName"
                  value={form.portfolioName}
                  onChange={(e) => setForm((f) => ({ ...f, portfolioName: e.target.value }))}
                  placeholder="My 401k Portfolio"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label>Risk Profile</Label>
                <div className="space-y-2">
                  {RISK_OPTIONS.map((opt) => {
                    const isActive = form.riskProfile === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, riskProfile: opt.value }))}
                        className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${isActive ? opt.active : opt.bg}`}
                      >
                        <div className={`w-3 h-3 rounded-full shrink-0 ${opt.dot}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-foreground">{opt.label}</div>
                          <div className="text-xs text-muted-foreground">{opt.desc}</div>
                        </div>
                        {isActive && <Check className="w-4 h-4 text-[#FF3D8F] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 h-11" onClick={() => setStep(1)}>Back</Button>
              <Button
                className="flex-1 bg-[#FF3D8F] hover:bg-[#E02E7A] text-white h-11"
                disabled={!canNext2}
                onClick={() => setStep(3)}
              >
                Continue <ChevronRight className="ml-1 w-4 h-4" />
              </Button>
            </div>
          </>
        )}

        {/* ─── Step 3 ─── */}
        {step === 3 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-[#1C0F2E] tracking-tight">Stay in the Loop</h1>
              <p className="text-muted-foreground text-sm mt-1">Choose how you'd like to be notified about your portfolio.</p>
            </div>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-border bg-muted/20">
                <div>
                  <div className="text-sm font-semibold text-foreground">Rebalance Alerts</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Email me when a rebalancing recommendation is generated</div>
                </div>
                <Switch
                  checked={form.emailNotifications}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, emailNotifications: v }))}
                />
              </div>
              <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-border bg-muted/20">
                <div>
                  <div className="text-sm font-semibold text-foreground">Weekly News Digest</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Get a curated weekly roundup of market-moving news</div>
                </div>
                <Switch
                  checked={form.emailDigest}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, emailDigest: v }))}
                />
              </div>
              <div className="rounded-xl bg-[#FFF0F7] border border-[#FF3D8F]/20 p-4 text-xs text-muted-foreground">
                📧 To receive emails, configure SMTP in your server environment (<code className="font-mono text-[#FF3D8F]">SMTP_HOST</code>, <code className="font-mono text-[#FF3D8F]">SMTP_USER</code>, <code className="font-mono text-[#FF3D8F]">SMTP_PASS</code>). You can change these preferences later in Settings.
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 h-11" onClick={() => setStep(2)}>Back</Button>
              <Button
                className="flex-1 bg-[#FF3D8F] hover:bg-[#E02E7A] text-white h-11"
                disabled={loading}
                onClick={handleCreate}
              >
                {loading ? "Creating…" : "Create My Portfolio 🎉"}
              </Button>
            </div>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground mt-6">
        Already have a portfolio? Ask your advisor to link your account.
      </p>
    </div>
  );
}
