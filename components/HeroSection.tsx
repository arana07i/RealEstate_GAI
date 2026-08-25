'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { ShieldCheck, Users, Home as HomeIcon, ChevronDown, Sparkles, Zap, ArrowUpRight, Cpu } from 'lucide-react';
import { useState, useEffect } from 'react';
import { SearchFilter } from '@/components/SearchFilter';

const stats = [
  { value: 580, label: 'Properties Transacted', icon: HomeIcon, color: 'cyan', growth: '+18.4% YoY' },
  { value: 99, label: 'AI Valuation Accuracy', icon: Cpu, suffix: '%', color: 'amber', growth: 'Neural Model' },
  { value: 140, label: 'Verified Global Investors', icon: Users, suffix: '+', color: 'emerald', growth: 'Active Nodes' },
  { value: 24, label: 'Avg Sale Velocity', icon: Zap, suffix: ' Days', color: 'violet', growth: '4x Industry Avg' },
];

const liveTickerItems = [
  '⚡ High Demand in Downtown District: +14.2% YoY Price Growth',
  '🔒 Smart Contract Escrow Activated across 100% of New Listings',
  '🌐 48 AI Valuations & 3D Tours Generated Today',
  '📈 Waterfront Yield Projected at 8.7% Net Annual ROI',
];

const featuredLocations = [
  { name: 'Downtown District', count: 120, trend: '+12%' },
  { name: 'Waterfront Bay', count: 98, trend: '+18%' },
  { name: 'City Center Hub', count: 86, trend: '+9%' },
  { name: 'Financial Core', count: 72, trend: '+15%' },
  { name: 'Silicon Hills', count: 54, trend: '+22%' },
];

function AnimatedCounter({ value, suffix = '+' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const duration = 1500;
    const steps = 40;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    
    return () => clearInterval(timer);
  }, [value]);
  
  return (
    <span className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums tracking-tight">
      {count}{suffix}
    </span>
  );
}

function LiveTicker() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % liveTickerItems.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto max-w-4xl mb-6 flex items-center justify-center">
      <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-surface-hover/80 border border-border-default backdrop-blur-md shadow-sm">
        <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
        <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-cyan-500 dark:text-cyan-400 font-bold">
          LIVE TELEMETRY
        </span>
        <div className="h-3 w-[1px] bg-border-default" />
        <motion.span
          key={index}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.3 }}
          className="text-xs sm:text-sm font-medium text-text-secondary truncate max-w-[280px] sm:max-w-md"
        >
          {liveTickerItems[index]}
        </motion.span>
      </div>
    </div>
  );
}

function StatsGrid() {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/30',
  };

  return (
    <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <motion.div
          key={stat.label}
          whileHover={{ y: -3, scale: 1.02 }}
          transition={{ duration: 0.2 }}
          className="relative rounded-2xl p-5 bg-surface-card/80 border border-border-default backdrop-blur-md shadow-md hover:border-cyan-500/30 transition-all"
        >
          <div className="flex items-center justify-between mb-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${colorMap[stat.color as keyof typeof colorMap]}`}>
              <stat.icon size={18} />
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-surface-hover text-text-secondary border border-border-default">
              {stat.growth}
            </span>
          </div>
          <AnimatedCounter value={stat.value} suffix={stat.suffix} />
          <p className="mt-1 text-xs font-semibold text-text-secondary tracking-wide">{stat.label}</p>
        </motion.div>
      ))}
    </div>
  );
}

function FeaturedLocations() {
  return (
    <div className="mt-12">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-tertiary flex items-center gap-2">
          <Sparkles size={13} className="text-accent" />
          High-Velocity Hotspots
        </p>
        <span className="text-[11px] text-text-tertiary font-mono">Real-time Demand Matrix</span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {featuredLocations.map((loc) => (
          <button
            key={loc.name}
            type="button"
            className="group px-3.5 py-2 rounded-xl text-xs font-medium text-text-primary bg-surface-card border border-border-default hover:border-accent/40 hover:bg-surface-hover transition-all flex items-center gap-2"
          >
            <span>{loc.name}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-hover text-accent font-bold">
              {loc.count} listings
            </span>
            <span className="text-[10px] font-mono text-emerald-500 flex items-center font-bold">
              {loc.trend}
              <ArrowUpRight size={10} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ScrollIndicator() {
  return (
    <div className="mt-12 flex justify-center">
      <button
        type="button"
        onClick={() => {
          const el = document.getElementById('listings');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        className="flex flex-col items-center gap-2 text-text-tertiary hover:text-accent transition-colors group"
      >
        <span className="text-xs font-mono uppercase tracking-widest">Explore Neural Property Grid</span>
        <ChevronDown size={18} className="group-hover:translate-y-1 transition-transform animate-bounce" />
      </button>
    </div>
  );
}

export function HeroSection() {
  const { scrollY } = useScroll();
  const backgroundY = useTransform(scrollY, [0, 500], [0, 100]);

  return (
    <section className="relative flex min-h-[90vh] flex-col justify-center pt-28 sm:pt-32 pb-16 overflow-hidden bg-grid-cyber">
      {/* Dynamic Ambient Background Elements */}
      <motion.div
        style={{ y: backgroundY }}
        className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
      >
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[800px] rounded-full bg-gradient-to-tr from-cyan-500/10 via-amber-500/5 to-transparent blur-[120px]" />
        <div className="absolute top-10 -left-20 h-72 w-72 rounded-full bg-amber-500/10 blur-[100px]" />
        <div className="absolute bottom-0 -right-20 h-80 w-80 rounded-full bg-cyan-500/10 blur-[100px]" />
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <LiveTicker />

        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-accent border border-accent/25 shadow-sm">
            <ShieldCheck size={14} className="text-accent" />
            <span>Autonomous Real Estate Intelligence</span>
          </div>

          {/* Futuristic Hero Headline */}
          <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold leading-[1.1] tracking-tight text-text-primary">
            The Neural Matrix for{' '}
            <span className="bg-gradient-to-r from-amber-400 via-amber-500 to-cyan-400 bg-clip-text text-transparent">
              Luxury Property
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-base sm:text-lg text-text-secondary leading-relaxed max-w-2xl mx-auto font-normal">
            Precision-engineered real estate with automated valuation models, 3D LiDAR spatial captures, and seamless smart-contract escrow.
          </p>
        </div>

        {/* High-Tech Search Console */}
        <div className="mt-10 mx-auto max-w-5xl">
          <SearchFilter />
        </div>

        {/* Featured Hotspots & Live Telemetry Grid */}
        <div className="mt-6 mx-auto max-w-5xl">
          <FeaturedLocations />
          <StatsGrid />
        </div>

        <ScrollIndicator />
      </div>
    </section>
  );
}
