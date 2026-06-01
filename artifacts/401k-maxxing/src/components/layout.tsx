import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Users, BarChart3, AlertCircle, LayoutDashboard, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, color: "text-[#4A90C4]", bg: "bg-[#D4E4F0]" },
  { href: "/clients", label: "Clients", icon: Users, color: "text-[#6BAA75]", bg: "bg-[#D8EFDB]" },
  { href: "/signals", label: "Pending Signals", icon: AlertCircle, color: "text-[#E08030]", bg: "bg-[#FDE8C8]" },
  { href: "/etfs", label: "ETF Universe", icon: BarChart3, color: "text-[#8B4C6B]", bg: "bg-[#FFCBE1]" },
  { href: "/regimes", label: "Market Regimes", icon: Activity, color: "text-[#7B6BAA]", bg: "bg-[#E8E0F5]" },
  { href: "/backtest", label: "Backtesting", icon: FlaskConical, color: "text-[#4A8080]", bg: "bg-[#C8E8E5]" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const today = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="h-14 border-b border-border bg-white/80 backdrop-blur-sm flex items-center justify-between px-5 sticky top-0 z-10 shrink-0" style={{ boxShadow: "0 1px 0 0 hsl(22 18% 86%)" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FFCBE1] to-[#D4E4F0] flex items-center justify-center overflow-hidden">
            <img src="/@assets/401kmaxxing_logo_1778636656737.png" alt="401k-Maxxing" className="w-8 h-8 object-cover" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-semibold text-sm text-[#261812] tracking-tight">401k-Maxxing</span>
            <span className="text-[10px] text-muted-foreground font-mono">{today}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-medium">System Online</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-52 shrink-0 hidden md:flex flex-col bg-white border-r border-sidebar-border" style={{ boxShadow: "1px 0 0 0 hsl(22 18% 92%)" }}>
          <nav className="flex-1 py-3 px-3 flex flex-col gap-0.5">
            <p className="px-2 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/60">Navigation</p>
            {NAV_ITEMS.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium transition-all duration-150 cursor-pointer rounded-xl",
                    isActive
                      ? "bg-[#FFCBE1] text-[#261812]"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}>
                    <div className={cn(
                      "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150",
                      isActive ? "bg-white/60" : item.bg
                    )}>
                      <Icon className={cn("w-3.5 h-3.5", isActive ? "text-[#8B4C6B]" : item.color)} />
                    </div>
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
          <div className="px-3 pb-4 pt-2 border-t border-sidebar-border">
            <div className="px-2 py-2 rounded-xl bg-muted/40 text-[10px] text-muted-foreground text-center font-mono">
              Regime-Aware Platform
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-auto p-5 md:p-7 bg-background">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
