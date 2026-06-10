import { Card, CardContent } from "@/components/ui/card";
import { Activity, Shield, Users, BarChart3, Zap, Globe } from "lucide-react";

const FEATURES = [
  {
    icon: Activity,
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
    title: "Regime Detection",
    desc: "Classifies the current market into one of 8 macro regimes — bull, bear, inflation, recession, high rates, rate cuts, geopolitical, or neutral — using quantitative signals.",
  },
  {
    icon: BarChart3,
    iconBg: "bg-sky-100",
    iconColor: "text-sky-600",
    title: "Mean-Variance Optimization",
    desc: "For each client and regime, generates a target ETF allocation that maximizes expected Sharpe ratio subject to risk and concentration constraints.",
  },
  {
    icon: Zap,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    title: "Rebalance Signals",
    desc: "Continuously monitors portfolio drift. Triggers a rebalance recommendation when holdings deviate from targets beyond a configurable threshold.",
  },
  {
    icon: Users,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    title: "Multi-Client Management",
    desc: "Manages multiple retirement portfolios with individual risk profiles, ETF universes, and performance tracking — all from a single dashboard.",
  },
  {
    icon: Shield,
    iconBg: "bg-pink-100",
    iconColor: "text-pink-600",
    title: "Risk-Profile Aware",
    desc: "From Very Conservative to Very Aggressive, each portfolio is optimized within constraints appropriate for the client's stated risk tolerance and time horizon.",
  },
  {
    icon: Globe,
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
    title: "ETF Universe",
    desc: "Covers 219 ETFs across equity, fixed income, commodities, real estate, and alternatives — with per-client restrictions to match plan menus.",
  },
];

const TEAM = [
  { initials: "AK", bg: "bg-violet-200", color: "text-violet-800", name: "Arjun Kapoor", role: "Portfolio Analytics" },
  { initials: "SC", bg: "bg-sky-200",    color: "text-sky-800",    name: "Sofia Chen",  role: "Regime Research" },
  { initials: "ML", bg: "bg-emerald-200",color: "text-emerald-800",name: "Marcus Lee",  role: "Platform Engineering" },
];

export default function About() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">About 401k-Maxxing</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          A regime-aware ETF portfolio optimization platform for retirement savings.
        </p>
      </div>

      <Card className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(60,20,100,0.07)" }}>
        <CardContent className="pt-6 pb-6">
          <h2 className="text-lg font-bold mb-3">What We Do</h2>
          <p className="text-sm text-foreground/80 leading-relaxed mb-3">
            401k-Maxxing is a quantitative portfolio management platform designed specifically for 401(k) and retirement-style portfolios. We combine macro regime analysis with modern portfolio theory to construct and maintain optimized ETF allocations for each client.
          </p>
          <p className="text-sm text-foreground/80 leading-relaxed mb-3">
            Traditional target-date funds ignore the current economic environment. We don't. Our system detects the prevailing market regime and shifts portfolio weights accordingly — reducing exposure to assets that historically underperform in that regime while increasing exposure to those that outperform.
          </p>
          <p className="text-sm text-foreground/80 leading-relaxed">
            The result is a dynamic, evidence-based portfolio that adapts as market conditions evolve, with automated rebalance signals to keep every client aligned with their target allocation.
          </p>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-base font-bold mb-3">Platform Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(60,20,100,0.07)" }}>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${f.iconBg}`}>
                      <Icon className={`w-4 h-4 ${f.iconColor}`} />
                    </div>
                    <div>
                      <p className="text-sm font-bold">{f.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-base font-bold mb-3">Our Team</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TEAM.map((m) => (
            <Card key={m.name} className="bg-card" style={{ boxShadow: "0 1px 4px 0 rgba(60,20,100,0.07)" }}>
              <CardContent className="pt-5 pb-5 flex flex-col items-center text-center gap-2">
                <div className={`w-12 h-12 rounded-full ${m.bg} ${m.color} flex items-center justify-center font-bold text-base`}>
                  {m.initials}
                </div>
                <div>
                  <p className="text-sm font-bold">{m.name}</p>
                  <p className="text-xs text-muted-foreground">{m.role}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-muted/50 border border-border p-4">
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          <strong className="text-foreground/60">Investment Disclaimer.</strong> 401k-Maxxing is a portfolio analytics and visualization tool. Nothing on this platform constitutes investment advice, a solicitation to buy or sell any security, or a guarantee of future returns. All portfolio optimization outputs are based on historical data and quantitative models, which may not accurately predict future market conditions. Investment involves risk, including the possible loss of principal. Past performance is not indicative of future results. You are solely responsible for all investment decisions made in connection with your retirement account. 401k-Maxxing and its operators are not registered investment advisers and assume no liability for investment losses or decisions made using this platform. Always consult a qualified financial professional before making investment decisions.
        </p>
      </div>
    </div>
  );
}
