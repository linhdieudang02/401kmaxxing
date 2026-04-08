import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

const MESSAGES = [
  "Tired of underperforming S&P 500?",
  "President's tweets spook your portfolio?",
  "Work on the trading floor and can't hold single stock?",
  "Welcome to 401k-maxxing",
];

export default function Landing() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = window.scrollY / maxScroll;
      const nextIndex = Math.min(MESSAGES.length - 1, Math.floor(progress * MESSAGES.length));
      setActiveIndex(nextIndex);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-[220vh] bg-background text-foreground">
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden px-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.12),_transparent_30%),radial-gradient(circle_at_bottom,_rgba(59,130,246,0.08),_transparent_35%)]" />
        <div className="relative max-w-4xl w-full text-center space-y-8">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.4em] text-muted-foreground">
            <Sparkles className="w-4 h-4 text-primary" />
            Regime-aware retirement alpha
          </div>

          <div className="relative h-56 sm:h-64 flex items-center justify-center">
            {MESSAGES.map((message, index) => {
              const active = index === activeIndex;
              const offset = index - activeIndex;
              return (
                <h1
                  key={message}
                  className="absolute max-w-3xl text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight transition-all duration-700 ease-out"
                  style={{
                    opacity: active ? 1 : 0,
                    transform: `translateY(${offset * 28}px) scale(${active ? 1 : 0.96})`,
                    filter: active ? "blur(0px)" : "blur(6px)",
                  }}
                >
                  {message}
                </h1>
              );
            })}
          </div>

          <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base">
            Scroll to reveal the story. 401k-maxxing helps advisors build portfolios that react to regimes instead of headlines.
          </p>

          <div className="flex items-center justify-center gap-3">
            <Link href="/dashboard">
              <Button size="lg">
                Enter Dashboard <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/clients/new">
              <Button size="lg" variant="outline">
                Onboard Client
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
