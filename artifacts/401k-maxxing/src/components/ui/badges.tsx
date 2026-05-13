import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function RegimeBadge({ regime }: { regime?: string }) {
  if (!regime) return null;
  
  const config: Record<string, string> = {
    bull_market:       "bg-emerald-300/10 text-emerald-300 border-emerald-300/25",
    bear_market:       "bg-rose-300/10    text-rose-300    border-rose-300/25",
    high_inflation:    "bg-amber-300/10   text-amber-300   border-amber-300/25",
    recession:         "bg-pink-300/10    text-pink-300    border-pink-300/25",
    high_rates:        "bg-violet-300/10  text-violet-300  border-violet-300/25",
    rate_cuts:         "bg-sky-300/10     text-sky-300     border-sky-300/25",
    geopolitical_risk: "bg-orange-300/10  text-orange-300  border-orange-300/25",
    neutral:           "bg-slate-400/10   text-slate-400   border-slate-400/25",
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
    no_action:       "bg-slate-400/10  text-slate-400  border-slate-400/25",
    light_rebalance: "bg-amber-200/10  text-amber-200  border-amber-200/25",
    full_rebalance:  "bg-orange-300/10 text-orange-300 border-orange-300/25",
    defensive_shift: "bg-rose-300/10   text-rose-300   border-rose-300/25",
  };

  const className = config[signalType] || config.no_action;
  const label = signalType.replace(/_/g, ' ').toUpperCase();

  return (
    <Badge variant="outline" className={cn("uppercase tracking-wider text-[10px] font-mono", className)}>
      {label}
    </Badge>
  );
}
