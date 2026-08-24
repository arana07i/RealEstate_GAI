'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, Menu, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { siteConfig } from '@/config/site';
import React from 'react';

const navLinks = [
  { href: '/#listings', label: 'Properties' },
  { href: '/#features', label: 'Features' },
  { href: '/#testimonials', label: 'Stories' },
  { href: '/#contact', label: 'Contact' },
];

const drawerVariants = {
  closed: { opacity: 0, x: '-100%' },
  open: { opacity: 1, x: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 30 } },
};

const itemVariants = {
  closed: { opacity: 0, x: -20 },
  open: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.08, type: 'spring' as const, stiffness: 300, damping: 30 },
  }),
};

export const Header = () => {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  // Memoize the scroll handler to prevent unnecessary re-renders
  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 50);
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Memoize the isActive function
  const isActive = useMemo(() => {
    return (href: string) => !href.includes('#') && pathname === href;
  }, [pathname]);

  // Memoize the scrolled state check
  const isScrolledOrNotHome = useMemo(() => scrolled || pathname !== '/', [scrolled, pathname]);

  // Memoize the theme toggle handler
  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  // Memoize the menu toggle handler
  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  // Memoize the close menu handler
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <motion.header
      animate={isScrolledOrNotHome ? 'scrolled' : 'top'}
      transition={{ duration: 0.4, ease: 'easeInOut' }}
      className={`fixed inset-x-0 top-0 z-50 h-16 ${
        isScrolledOrNotHome
          ? 'glass-strong border-b border-border/50'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          <motion.span
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-sm font-bold text-primary-dark"
          >
            {siteConfig.name.charAt(0)}
          </motion.span>
          <span>
            <span className={`block text-sm font-bold leading-tight transition-colors duration-300 ${isScrolledOrNotHome ? 'text-text-primary' : 'text-text-primary'}`}>
              {siteConfig.name}
            </span>
            <span className={`block text-xs tracking-wide ${isScrolledOrNotHome ? 'text-text-secondary' : 'text-text-secondary'}`}>
              Real Estate
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
          {navLinks.map((link, i) => (
            <motion.div key={link.href} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
              <Link
                href={link.href}
                className={`relative text-sm font-medium transition-all duration-300 hover:text-accent ${
                  isActive(link.href) ? 'text-accent' : isScrolledOrNotHome ? 'text-text-secondary' : 'text-white/80'
                }`}
              >
                {link.label}
                {isActive(link.href) && (
                  <motion.span
                    layoutId="activeNav"
                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-accent rounded-full"
                  />
                )}
              </Link>
            </motion.div>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            onClick={toggleTheme}
            className={`hidden p-2 rounded-lg transition-colors duration-300 lg:inline-flex ${
              isScrolledOrNotHome
                ? 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                : 'text-text-secondary hover:text-accent'
            }`}
            aria-label="Toggle theme"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <motion.div initial={{ rotate: 0 }} animate={{ rotate: theme === 'dark' ? 180 : 0 }} transition={{ duration: 0.3 }}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </motion.div>
          </motion.button>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
            <Link href="/admin/login" className="btn btn-primary hidden lg:inline-flex">
              Agent Login
            </Link>
          </motion.div>

          <motion.button
            type="button"
            className={`flex items-center justify-center p-2 rounded-lg lg:hidden transition-colors duration-300 ${
              isScrolledOrNotHome
                ? 'text-text-primary hover:bg-surface-hover'
                : 'text-text-primary hover:bg-white/10'
            }`}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={toggleMenu}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            variants={drawerVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="absolute inset-x-0 top-full border-t border-border-default/50 glass-strong"
            aria-label="Mobile"
          >
            <ul className="flex flex-col items-center gap-6 py-8 px-6">
              {navLinks.map((link, i) => (
                <motion.li
                  key={link.href}
                  custom={i}
                  variants={itemVariants}
                  initial="closed"
                  animate="open"
                  exit="closed"
                >
                  <Link
                    href={link.href}
                    className="text-base font-medium text-text-primary transition-all duration-300 hover:text-accent"
                    onClick={closeMenu}
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
              <motion.li
                custom={navLinks.length}
                variants={itemVariants}
                initial="closed"
                animate="open"
                exit="closed"
                className="mt-2 flex w-full flex-col gap-3"
              >
                <Link href="/admin/login" className="btn btn-primary w-full justify-center" onClick={closeMenu}>
                  Agent Login
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center justify-center gap-2 text-sm font-medium text-text-tertiary transition-colors duration-300 hover:text-accent"
                >
                  {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
              </motion.li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

// Memoize Header to prevent unnecessary re-renders
export default React.memo(Header);
