import { useEffect, useState, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp } from "lucide-react";

const SLIDES = [
  {
    text: "Tired of underperforming S&P 500?",
    sub: "Most portfolios trail the benchmark by 2–4% annually. Regime drift is the silent killer.",
    accent: false,
    color: "text-foreground",
  },
  {
    text: "President's tweets spook your portfolio?",
    sub: "Headline-driven volatility spikes are regime signals in disguise. React smarter, not faster.",
    accent: false,
    color: "text-foreground",
  },
  {
    text: "Work on the trading floor and can't hold single stock?",
    sub: "Compliance-friendly ETF portfolios built around your restrictions — automatically rebalanced.",
    accent: false,
    color: "text-foreground",
  },
  {
    text: "Welcome to 401k-maxxing.",
    sub: "Regime-aware ETF optimization. Institutional-grade portfolio construction for every client.",
    accent: true,
    color: "text-primary",
  },
];

export default function Landing() {
  const [scrollPct, setScrollPct] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const max = el.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const segmentSize = 1 / SLIDES.length;
  const activeIndex = Math.min(SLIDES.length - 1, Math.floor(scrollPct * SLIDES.length));
  const segmentProgress = (scrollPct - activeIndex * segmentSize) / segmentSize;

  return (
    <div
      ref={containerRef}
      className="min-h-[350vh] bg-background text-foreground relative dark"
    >
      {/* Floating top nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary text-primary-foreground flex items-center justify-center font-bold font-mono tracking-tighter text-xs">
            401k
          </div>
          <span className="font-bold tracking-tight text-sm hidden sm:block">401k-Maxxing</span>
        </div>
        <Link href="/dashboard">
          <Button size="sm" variant="outline" className="text-xs">
            Enter App <ArrowRight className="w-3 h-3 ml-1.5" />
          </Button>
        </Link>
      </nav>

      {/* Sticky viewport */}
      <div className="sticky top-0 h-screen flex flex-col items-center justify-center overflow-hidden px-6">
        {/* Ambient background gradient that shifts with each slide */}
        <div
          className="absolute inset-0 transition-all duration-1000"
          style={{
            background: activeIndex === SLIDES.length - 1
              ? "radial-gradient(ellipse at 50% 30%, rgba(34,197,94,0.18) 0%, transparent 60%), radial-gradient(ellipse at 50% 80%, rgba(59,130,246,0.10) 0%, transparent 60%)"
              : "radial-gradient(ellipse at 50% 20%, rgba(255,255,255,0.03) 0%, transparent 50%)",
          }}
        />

        <div className="relative max-w-4xl w-full text-center space-y-6 sm:space-y-10">
          {/* Slide counter dots */}
          <div className="flex items-center justify-center gap-2">
            {SLIDES.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-500"
                style={{
                  width: i === activeIndex ? 24 : 6,
                  height: 6,
                  backgroundColor: i === activeIndex
                    ? "hsl(var(--primary))"
                    : i < activeIndex
                    ? "hsl(var(--primary) / 0.4)"
                    : "hsl(var(--border))",
                }}
              />
            ))}
          </div>

          {/* Headlines — cross-fade stack */}
          <div className="relative h-48 sm:h-56 flex items-center justify-center">
            {SLIDES.map((slide, index) => {
              const active = index === activeIndex;
              const offset = index - activeIndex;
              return (
                <div
                  key={index}
                  className="absolute inset-x-0 transition-all duration-700 ease-out"
                  style={{
                    opacity: active ? 1 : 0,
                    transform: `translateY(${offset * 32}px) scale(${active ? 1 : 0.94})`,
                    filter: active ? "blur(0px)" : "blur(8px)",
                    pointerEvents: active ? "auto" : "none",
                  }}
                >
                  <h1
                    className={`text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight ${slide.color}`}
                  >
                    {slide.text}
                  </h1>
                </div>
              );
            })}
          </div>

          {/* Sub-text */}
          <div className="relative h-12 flex items-center justify-center">
            {SLIDES.map((slide, index) => {
              const active = index === activeIndex;
              return (
                <p
                  key={index}
                  className="absolute max-w-xl text-sm sm:text-base text-muted-foreground transition-all duration-500"
                  style={{
                    opacity: active ? 1 : 0,
                    transform: `translateY(${(index - activeIndex) * 16}px)`,
                    pointerEvents: active ? "auto" : "none",
                  }}
                >
                  {slide.sub}
                </p>
              );
            })}
          </div>

          {/* Scroll progress bar */}
          <div className="w-full max-w-xs mx-auto h-0.5 bg-border/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-150"
              style={{ width: `${scrollPct * 100}%` }}
            />
          </div>

          {/* CTA — always visible, highlights on final slide */}
          <div
            className="flex items-center justify-center gap-3 transition-all duration-700"
            style={{
              opacity: activeIndex === SLIDES.length - 1 ? 1 : 0.4,
              transform: `scale(${activeIndex === SLIDES.length - 1 ? 1 : 0.97})`,
            }}
          >
            <Link href="/dashboard">
              <Button size="lg" className="gap-2 shadow-lg">
                <TrendingUp className="w-4 h-4" />
                Enter Dashboard
              </Button>
            </Link>
            <Link href="/clients/new">
              <Button size="lg" variant="outline">
                Onboard Client
              </Button>
            </Link>
          </div>

          {/* Scroll hint — visible only on first slide */}
          <div
            className="flex flex-col items-center gap-1.5 transition-all duration-500"
            style={{ opacity: activeIndex === 0 ? 0.5 : 0 }}
          >
            <span className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground">Scroll</span>
            <div className="w-px h-6 bg-border animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
