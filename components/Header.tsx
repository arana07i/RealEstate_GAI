'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, Menu, X, Sparkles, Activity, ShieldCheck } from 'lucide-react';
import { useTheme } from 'next-themes';
import { siteConfig } from '@/config/site';
import React from 'react';

const navLinks = [
  { href: '/#listings', label: 'Properties' },
  { href: '/#features', label: 'AI Intelligence' },
  { href: '/#market-trends', label: 'Market Analytics' },
  { href: '/#testimonials', label: 'Testimonials' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/#faq', label: 'FAQ' },
];

const drawerVariants = {
  closed: { opacity: 0, y: -20, transition: { duration: 0.2 } },
  open: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 350, damping: 28 } },
};

const itemVariants = {
  closed: { opacity: 0, x: -15 },
  open: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.05, type: 'spring' as const, stiffness: 350, damping: 28 },
  }),
};

export const Header = () => {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 20);
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isActive = useMemo(() => {
    return (href: string) => !href.includes('#') && pathname === href;
  }, [pathname]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 sm:px-6 py-3 transition-all duration-300">
      <div
        className={`mx-auto max-w-7xl rounded-2xl transition-all duration-300 ${
          scrolled
            ? 'glass-cyber shadow-2xl border border-white/10 dark:border-cyan-500/20 py-2.5 px-4 sm:px-6'
            : 'bg-surface/40 backdrop-blur-md border border-border-default/40 py-3 px-4 sm:px-6'
        }`}
      >
        <div className="flex items-center justify-between">
          {/* Logo with Cyber Glow */}
          <Link href="/" className="flex items-center gap-3 group focus-visible:outline-none">
            <div className="relative">
              <motion.div
                whileHover={{ scale: 1.08, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-cyan-400 p-[1.5px] shadow-lg shadow-amber-500/20"
              >
                <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-surface dark:bg-[#060a14] text-text-primary">
                  <Sparkles size={18} className="text-amber-400 dark:text-cyan-400 group-hover:rotate-12 transition-transform duration-300" />
                </div>
              </motion.div>
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface dark:ring-[#060a14] animate-pulse" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-text-primary">
                  {siteConfig.name}
                </span>
                <span className="hidden sm:inline-block rounded px-1.5 py-0.2 text-[9px] font-bold tracking-widest uppercase bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/30">
                  AI v2.4
                </span>
              </div>
              <span className="text-[11px] font-medium text-text-tertiary tracking-wide">
                Next-Gen Real Estate Engine
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 xl:gap-2 lg:flex" aria-label="Primary">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200 rounded-lg hover:text-accent hover:bg-surface-hover/60 ${
                  isActive(link.href)
                    ? 'text-accent bg-accent-soft'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Action Center */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Telemetry Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs font-semibold">
              <Activity size={12} className="animate-pulse text-emerald-400" />
              <span className="text-[11px] uppercase tracking-wider font-mono">Neural Grid Active</span>
            </div>

            {/* Theme Switcher */}
            <motion.button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-default bg-surface-hover text-text-secondary hover:text-text-primary hover:border-cyan-500/40 hover:bg-surface-active transition-all focus-visible:outline-none"
              aria-label="Toggle theme"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {mounted ? (
                <motion.div
                  key={theme}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  {theme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} className="text-slate-700" />}
                </motion.div>
              ) : (
                <div className="h-[17px] w-[17px]" />
              )}
            </motion.button>

            {/* Agent / Admin Portal Button */}
            <Link
              href="/admin/login"
              className="btn btn-primary hidden sm:inline-flex text-xs uppercase tracking-wider shadow-sm"
            >
              <ShieldCheck size={14} />
              Portal Access
            </Link>

            {/* Mobile Menu Trigger */}
            <motion.button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-default bg-surface-hover text-text-primary lg:hidden focus-visible:outline-none"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              onClick={toggleMenu}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </motion.button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              variants={drawerVariants}
              initial="closed"
              animate="open"
              exit="closed"
              className="mt-3 rounded-xl border border-border-default bg-surface-card/95 p-4 backdrop-blur-xl lg:hidden shadow-2xl"
              aria-label="Mobile Navigation"
            >
              <div className="flex flex-col gap-2">
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.href}
                    custom={i}
                    variants={itemVariants}
                    initial="closed"
                    animate="open"
                    exit="closed"
                  >
                    <Link
                      href={link.href}
                      className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-surface-hover hover:text-accent transition-colors"
                      onClick={closeMenu}
                    >
                      <span>{link.label}</span>
                      <span className="text-xs text-text-tertiary">→</span>
                    </Link>
                  </motion.div>
                ))}

                <div className="mt-3 pt-3 border-t border-border-default flex flex-col gap-2">
                  <Link
                    href="/admin/login"
                    className="btn btn-primary w-full justify-center text-xs uppercase tracking-wider py-2.5"
                    onClick={closeMenu}
                  >
                    <ShieldCheck size={15} />
                    Agent & Investor Portal
                  </Link>
                  <div className="flex items-center justify-between px-2 pt-2 text-xs text-text-tertiary">
                    <span className="flex items-center gap-1.5 text-emerald-500 font-mono text-[11px]">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                      SYSTEM STATUS: OPTIMAL
                    </span>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex items-center gap-1.5 text-text-secondary hover:text-text-primary"
                    >
                      {mounted && theme === 'dark' ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} />}
                      <span>{mounted ? (theme === 'dark' ? 'Light View' : 'Cyber Dark') : 'Theme'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default React.memo(Header);

