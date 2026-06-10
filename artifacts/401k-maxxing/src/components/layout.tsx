import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Users, BarChart3, AlertCircle, LayoutDashboard, FlaskConical, BookOpen, Info, LogOut, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useClerk, useUser } from "@clerk/react";
import logoImg from "@assets/401kmaxxing_logo_1778636656737.png";

const NAV_ITEMS = [
  { href: "/dashboard",  label: "Dashboard",       icon: LayoutDashboard, iconBg: "bg-sky-400/20",    iconColor: "text-sky-300",     protected: true },
  { href: "/clients",    label: "Clients",          icon: Users,           iconBg: "bg-emerald-400/20",iconColor: "text-emerald-300", protected: true },
  { href: "/signals",    label: "Pending Signals",  icon: AlertCircle,     iconBg: "bg-amber-400/20",  iconColor: "text-amber-300",   protected: true },
  { href: "/etfs",       label: "ETF Universe",     icon: BarChart3,       iconBg: "bg-pink-400/20",   iconColor: "text-pink-300",    protected: true },
  { href: "/regimes",    label: "Market Regimes",   icon: Activity,        iconBg: "bg-violet-400/20", iconColor: "text-violet-300",  protected: true },
  { href: "/backtest",   label: "Backtesting",      icon: FlaskConical,    iconBg: "bg-teal-400/20",   iconColor: "text-teal-300",    protected: true },
];

const PUBLIC_NAV_ITEMS = [
  { href: "/education",  label: "401k Education",   icon: BookOpen,        iconBg: "bg-yellow-400/20", iconColor: "text-yellow-300",  protected: false },
  { href: "/about",      label: "About",             icon: Info,            iconBg: "bg-rose-400/20",   iconColor: "text-rose-300",    protected: false },
];

function UserMenu() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  if (!user) return null;

  const initials = user.firstName && user.lastName
    ? `${user.firstName[0]}${user.lastName[0]}`
    : (user.emailAddresses[0]?.emailAddress ?? "?")[0].toUpperCase();

  return (
    <div className="px-3 pb-4 pt-2 border-t border-sidebar-border">
      <div className="flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-white/10 cursor-pointer group transition-all">
        <div className="w-7 h-7 rounded-full bg-[#FF3D8F]/30 text-pink-200 flex items-center justify-center text-xs font-bold shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-sidebar-foreground/80 truncate">
            {user.firstName ?? user.emailAddresses[0]?.emailAddress}
          </p>
          <p className="text-[10px] text-sidebar-foreground/40 truncate">
            {user.emailAddresses[0]?.emailAddress}
          </p>
        </div>
        <button
          onClick={() => signOut({ redirectUrl: basePath || "/" })}
          className="shrink-0 text-sidebar-foreground/30 hover:text-rose-300 transition-colors"
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();

  const today = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  const allNavItems = user
    ? [...NAV_ITEMS, ...PUBLIC_NAV_ITEMS]
    : PUBLIC_NAV_ITEMS;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="h-14 border-b border-border bg-white/90 backdrop-blur-sm flex items-center justify-between px-5 sticky top-0 z-10 shrink-0" style={{ boxShadow: "0 1px 0 0 hsl(268 28% 82%)" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl overflow-hidden shadow-sm shrink-0">
            <img src={logoImg} alt="401k-Maxxing" className="w-8 h-8 object-cover" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-extrabold text-sm text-[#1C0F2E] tracking-tight">401k-Maxxing</span>
            <span className="text-[10px] text-muted-foreground font-mono">{today}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold">System Online</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-52 shrink-0 hidden md:flex flex-col bg-sidebar border-r border-sidebar-border">
          <nav className="flex-1 py-3 px-3 flex flex-col gap-0.5 overflow-y-auto">
            {user && (
              <>
                <p className="px-2 pt-1 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40">Platform</p>
                {NAV_ITEMS.map((item) => {
                  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href}>
                      <div className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer rounded-xl",
                        isActive
                          ? "bg-[#FF3D8F] text-white shadow-sm"
                          : "text-sidebar-foreground/70 hover:bg-white/10 hover:text-sidebar-foreground"
                      )}>
                        <div className={cn(
                          "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150",
                          isActive ? "bg-white/20" : item.iconBg
                        )}>
                          <Icon className={cn("w-3.5 h-3.5", isActive ? "text-white" : item.iconColor)} />
                        </div>
                        <span>{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
                <div className="my-1 border-t border-sidebar-border/50" />
              </>
            )}
            <p className="px-2 pt-1 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40">Resources</p>
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = location === item.href || location.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer rounded-xl",
                    isActive
                      ? "bg-[#FF3D8F] text-white shadow-sm"
                      : "text-sidebar-foreground/70 hover:bg-white/10 hover:text-sidebar-foreground"
                  )}>
                    <div className={cn(
                      "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150",
                      isActive ? "bg-white/20" : item.iconBg
                    )}>
                      <Icon className={cn("w-3.5 h-3.5", isActive ? "text-white" : item.iconColor)} />
                    </div>
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>

          {user ? (
            <UserMenu />
          ) : (
            <div className="px-3 pb-4 pt-2 border-t border-sidebar-border">
              <Link href="/sign-in">
                <div className="w-full text-center text-xs font-bold py-2 rounded-xl bg-[#FF3D8F] text-white hover:bg-[#E02E7A] transition-colors cursor-pointer">
                  Sign In
                </div>
              </Link>
            </div>
          )}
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
