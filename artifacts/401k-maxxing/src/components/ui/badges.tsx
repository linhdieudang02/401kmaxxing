import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function RegimeBadge({ regime }: { regime?: string }) {
  if (!regime) return null;
  
  const config: Record<string, string> = {
    bull_market: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    bear_market: "bg-red-500/10 text-red-500 border-red-500/20",
    high_inflation: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    recession: "bg-red-500/10 text-red-500 border-red-500/20",
    high_rates: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    rate_cuts: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
    geopolitical_risk: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    neutral: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  };

  const className = config[regime] || config.neutral;
  const label = regime.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  return (
    <Badge variant="outline" className={cn("uppercase tracking-wider text-[10px] font-mono", className)}>
      {label}
    </Badge>
  );
}

export function SignalBadge({ signalType }: { signalType?: string }) {
  if (!signalType) return null;
  
  const config: Record<string, string> = {
    no_action: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    light_rebalance: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    full_rebalance: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    defensive_shift: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  const className = config[signalType] || config.no_action;
  const label = signalType.replace(/_/g, ' ').toUpperCase();

  return (
    <Badge variant="outline" className={cn("uppercase tracking-wider text-[10px] font-mono", className)}>
      {label}
    </Badge>
  );
}
