'use client';

import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Shield, Award, Users, TrendingUp, Home as HomeIcon, ArrowRight, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { SearchFilter } from '@/components/SearchFilter';

const stats = [
  { value: 500, label: 'Properties Sold', icon: HomeIcon, color: 'emerald' },
  { value: 120, label: 'Happy Families', icon: Users, color: 'accent' },
  { value: 20, label: 'Years Experience', icon: Award, color: 'blue' },
  { value: 99, label: 'Satisfaction', icon: TrendingUp, suffix: '%', color: 'indigo' },
];

const featuredLocations = [
  { name: 'Downtown District', count: 120 },
  { name: 'Waterfront Area', count: 98 },
  { name: 'City Center', count: 86 },
  { name: 'Business District', count: 72 },
];

function AnimatedCounter({ value, suffix = '+' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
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
    <motion.span
      initial={false}
      animate={{ opacity: 1, scale: 1 }}
      className="text-3xl font-bold text-text-primary tabular-nums"
    >
      {count}{suffix}
    </motion.span>
  );
}

function StatsGrid() {
  const colorClasses = {
    emerald: 'bg-emerald-500',
    accent: 'bg-accent',
    blue: 'bg-blue-500',
    indigo: 'bg-indigo-500',
  };

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.6 }}
      className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 + index * 0.1, type: 'spring' }}
          className="glass rounded-xl p-5 text-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
          whileHover={{ scale: 1.03 }}
        >
          <div className={`mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${colorClasses[stat.color as keyof typeof colorClasses]} shadow-md`}>
            <stat.icon size={20} className="text-white" />
          </div>
          <AnimatedCounter value={stat.value} suffix={stat.suffix} />
          <p className="mt-1 text-xs font-medium text-text-secondary">{stat.label}</p>
        </motion.div>
      ))}
    </motion.div>
  );
}

function FeaturedLocations() {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8 }}
      className="mt-16"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-4">
        Featured Locations
      </p>
      <div className="flex flex-wrap gap-3">
        {featuredLocations.map((loc) => (
          <motion.button
            key={loc.name}
            type="button"
            className="glass px-4 py-2 rounded-lg text-sm font-medium text-text-primary hover:bg-white/10 transition-all"
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(255,255,255,0.15)' }}
            whileTap={{ scale: 0.95 }}
          >
            {loc.name}
            <span className="ml-2 text-xs text-accent">{loc.count} listings</span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

function ScrollIndicator() {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.2 }}
      className="absolute bottom-8 left-1/2 -translate-x-1/2"
    >
      <motion.button
        type="button"
        onClick={() => {
          const el = document.getElementById('listings');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        className="flex flex-col items-center gap-2 text-text-secondary hover:text-accent transition-colors"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <span className="text-xs font-medium">Explore Properties</span>
        <ChevronDown size={20} />
      </motion.button>
    </motion.div>
  );
}

export function HeroSection() {
  const { scrollY } = useScroll();
  const backgroundY = useTransform(scrollY, [0, 500], [0, 150]);

  return (
    <section className="relative flex min-h-[87vh] items-center pt-24 sm:pt-28 overflow-hidden">
      <motion.div
        style={{ y: backgroundY }}
        className="absolute inset-0 z-0"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-surface via-surface-elevated to-surface-card" />
        <div className="absolute inset-0 bg-[url('/images/hero.jpg')] bg-cover bg-center opacity-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface/90 via-surface/60 to-transparent" />
        
        <motion.div
          className="absolute top-20 -left-40 h-96 w-96 rounded-full bg-accent/10 blur-3xl"
          animate={{ scale: [1, 1.3, 1], x: [-20, 20, -20] }}
          transition={{ duration: 15, repeat: Infinity }}
        />
        <motion.div
          className="absolute -bottom-40 -right-20 h-80 w-80 rounded-full bg-primary/20 blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], y: [-20, 20, -20] }}
          transition={{ duration: 12, repeat: Infinity }}
        />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10">
        <div className="max-w-3xl">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-accent backdrop-blur border border-border-default"
          >
            <Shield size={14} />
            Premium Real Estate Platform
          </motion.div>

          <motion.h1
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mt-8 text-5xl font-bold leading-tight tracking-tight text-text-primary sm:text-6xl lg:text-7xl"
          >
            Find Your <span className="text-gradient-accent">Perfect Property</span>
          </motion.h1>

          <motion.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 max-w-xl text-lg text-text-secondary"
          >
            Discover handpicked luxury properties in prime locations worldwide. From exclusive villas to premium apartments with world-class amenities.
          </motion.p>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-10 flex flex-wrap gap-4"
          >
            <Link href="/onboarding">
              <span className={buttonVariants({ variant: 'premium', size: 'lg' })}>
                Start Free Trial
                <ArrowRight size={18} />
              </span>
            </Link>
            <Link href="#listings">
              <span className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Browse Properties
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 max-w-2xl"
          >
            <SearchFilter />
          </motion.div>

          <FeaturedLocations />
          <StatsGrid />
        </div>
      </div>

      <ScrollIndicator />
    </section>
  );
}
