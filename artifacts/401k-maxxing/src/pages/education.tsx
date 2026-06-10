import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, TrendingUp, Shield, BarChart3, PiggyBank, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

const TOPICS = [
  {
    icon: PiggyBank,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    title: "What is a 401(k)?",
    summary: "A tax-advantaged retirement savings account sponsored by your employer.",
    body: `A 401(k) is a retirement savings plan offered by many American employers that has tax advantages. Contributions are made with pre-tax dollars, reducing your taxable income today. The money grows tax-deferred — you don't pay taxes on gains until you withdraw in retirement.

In 2025, you can contribute up to $23,500 per year ($31,000 if you're 50+). Many employers match a portion of your contributions — this is free money you should always capture in full. Funds are invested in a menu of options your plan offers, typically mutual funds and ETFs tracking stock or bond indices.`,
  },
  {
    icon: TrendingUp,
    iconBg: "bg-sky-100",
    iconColor: "text-sky-600",
    title: "ETFs vs Mutual Funds",
    summary: "ETFs trade like stocks, offer lower costs, and are more tax-efficient than most mutual funds.",
    body: `Exchange-Traded Funds (ETFs) are baskets of securities that trade on an exchange just like stocks. They typically track an index (like the S&P 500) and have very low expense ratios — often under 0.10% per year.

Mutual funds pool investor money and are priced once per day at market close. Index mutual funds are similar to ETFs in holdings but slightly less tax-efficient. Actively managed mutual funds attempt to beat the market but charge higher fees and statistically underperform their benchmarks over the long term.

In a 401(k), both ETFs and index mutual funds are excellent choices. Prioritize low cost (expense ratio) over everything else.`,
  },
  {
    icon: BarChart3,
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
    title: "Asset Allocation & Risk",
    summary: "How you split your money between stocks, bonds, and other assets determines your risk and return.",
    body: `Asset allocation is the strategic distribution of your portfolio across asset classes — primarily stocks (equities) and bonds (fixed income), plus alternatives like commodities or real estate.

Stocks historically return ~10% annually but with high volatility. Bonds return ~4–5% with much less volatility. A typical rule of thumb is to subtract your age from 110 to get your stock percentage (e.g., at 30: 80% stocks, 20% bonds) — but your actual risk tolerance, time horizon, and goals matter more than any formula.

This platform lets you choose a risk profile from Very Conservative to Very Aggressive and automatically builds a target allocation that matches your comfort with volatility.`,
  },
  {
    icon: Shield,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    title: "Market Regimes Explained",
    summary: "Markets cycle through distinct regimes — bull, bear, inflation, recession — each favoring different assets.",
    body: `A market regime describes the prevailing macroeconomic and market environment. Different regimes favor different asset classes:

• Bull Market — strong equity returns; tilt toward stocks (SPY, QQQ)
• Bear Market — risk-off environment; shift toward bonds (AGG), gold (GLD), defensive sectors
• Inflationary — real assets shine; favor TIPS, commodities (GLD, DBC), energy (XLE)
• Recession — safety first; long-duration bonds (TLT), dividend equities, low-beta stocks
• High Rates — bond prices fall; shorter duration bonds, value equities, financials (XLF)
• Rate Cuts — bond prices rise; long-duration bonds rally, growth stocks (QQQ) benefit

This platform classifies the current regime and adjusts portfolio target weights accordingly — giving you a scientifically grounded, regime-aware portfolio.`,
  },
  {
    icon: RefreshCw,
    iconBg: "bg-pink-100",
    iconColor: "text-pink-600",
    title: "Portfolio Rebalancing",
    summary: "Rebalancing restores your target allocation as markets drift your portfolio off-course.",
    body: `Over time, some holdings grow faster than others, causing your portfolio to drift away from its target allocation. If stocks surge, you end up with more equity exposure than intended — meaning more risk than you signed up for.

Rebalancing means selling assets that have grown above target weight and buying assets that have fallen below. It enforces discipline: you systematically sell high and buy low.

This platform monitors portfolio drift automatically. When any holding deviates more than the threshold from its target weight, a rebalance signal is generated. You can review the suggested trades and execute them to restore alignment with your target allocation.`,
  },
  {
    icon: BookOpen,
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
    title: "Maximizing Your 401(k)",
    summary: "Simple habits that compound into huge retirement wealth over time.",
    body: `The most important 401(k) decisions are behavioral, not financial:

1. Contribute at least enough to capture the full employer match — ignoring the match is leaving part of your salary on the table.
2. Increase your contribution rate by 1% every year, or whenever you get a raise.
3. Choose low-cost index funds. A 1% lower expense ratio over 30 years can mean 20–25% more wealth at retirement.
4. Don't panic-sell during downturns. Time in the market beats timing the market.
5. Rebalance once or twice per year to maintain your target allocation.
6. If available, use a Roth 401(k) option early in your career when your tax rate is likely lowest.

This platform automates the analytical work — regime detection, optimization, rebalance signals — so you can focus on the decisions that matter most.`,
  },
];

function TopicCard({ topic }: { topic: typeof TOPICS[0] }) {
  const [open, setOpen] = useState(false);
  const Icon = topic.icon;
  return (
    <Card
      className="bg-card cursor-pointer transition-all duration-200 hover:translate-y-[-1px]"
      style={{ boxShadow: "0 1px 4px 0 rgba(60,20,100,0.07)" }}
      onClick={() => setOpen((v) => !v)}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${topic.iconBg}`}>
            <Icon className={`w-4.5 h-4.5 ${topic.iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base font-bold">{topic.title}</CardTitle>
            <p className="text-sm text-muted-foreground mt-0.5">{topic.summary}</p>
          </div>
          <div className="shrink-0 text-muted-foreground mt-0.5">
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="pt-0 pb-5">
          <div className="ml-12 border-t border-border pt-3">
            {topic.body.split("\n\n").map((para, i) => (
              <p key={i} className="text-sm text-foreground/80 leading-relaxed mt-2 first:mt-0 whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function Education() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">401(k) Investing Education</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Core concepts to help you understand how your retirement portfolio works.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {TOPICS.map((topic) => (
          <TopicCard key={topic.title} topic={topic} />
        ))}
      </div>

      <div className="rounded-xl bg-muted/50 border border-border p-4 text-xs text-muted-foreground leading-relaxed">
        <strong className="text-foreground/70">Educational content only.</strong> The information on this page is provided for general educational purposes and does not constitute investment, tax, or legal advice. Past performance of any asset class does not guarantee future results. Consult a qualified financial advisor before making investment decisions.
      </div>
    </div>
  );
}
