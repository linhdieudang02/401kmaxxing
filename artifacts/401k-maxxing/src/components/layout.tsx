import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Users, BarChart3, AlertCircle, LayoutDashboard, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/signals", label: "Pending Signals", icon: AlertCircle },
  { href: "/etfs", label: "ETF Universe", icon: BarChart3 },
  { href: "/regimes", label: "Market Regimes", icon: Activity },
  { href: "/backtest", label: "Backtesting", icon: FlaskConical },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="h-14 border-b border-border bg-[#D4E4F0] flex items-center justify-between px-4 sticky top-0 z-10 shrink-0">
        <div className="flex items-center gap-3">
          <img src="/@assets/401kmaxxing_logo_1778636656737.png" alt="401k-Maxxing" className="w-8 h-8 rounded-full object-cover" />
          <span className="font-bold tracking-tight text-[#8B4C6B]">401k-Maxxing</span>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> System Online</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-border bg-card shrink-0 hidden md:flex flex-col">
          <nav className="flex-1 py-4 px-2 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div className={cn(
                    "flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer rounded-xl",
                    isActive ? "bg-accent text-accent-foreground border-l-2 border-primary" : "text-muted-foreground border-l-2 border-transparent"
                  )}>
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6 bg-background">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
