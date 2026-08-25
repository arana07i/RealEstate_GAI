'use client';

import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { Send, Mail, Globe, Shield, Terminal, ArrowUp, Cpu } from 'lucide-react';

const footerLinks = {
  platform: [
    { href: '/#features', label: 'Autonomous Core' },
    { href: '/#listings', label: 'Quantum Inventory' },
    { href: '/#pricing', label: 'License Tiers' },
    { href: '/#testimonials', label: 'Investor Logs' },
  ],
  company: [
    { href: '/#features', label: 'Architecture Overview' },
    { href: `mailto:${siteConfig.email}`, label: 'Direct Telemetry Link' },
    { href: '/onboarding', label: 'Broker Onboarding' },
  ],
  legal: [
    { href: '/privacy', label: 'Privacy Protocols' },
    { href: '/terms', label: 'Terms of Engagement' },
  ],
};

export function Footer() {
  return (
    <footer className="relative bg-surface border-t border-border-default/60 text-text-secondary overflow-hidden">
      {/* Background cyber grid effect */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 md:gap-10 lg:gap-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-amber-400 p-[1.5px] shadow-lg shadow-cyan-500/20">
                <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-black text-xs font-mono font-extrabold text-cyan-400">
                  <Cpu size={20} className="text-cyan-400 group-hover:rotate-45 transition-transform duration-500" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-wider text-text-primary font-mono flex items-center gap-1.5">
                  {siteConfig.name.toUpperCase()}
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">AI 2.0</span>
                </span>
                <span className="text-xs text-text-tertiary font-mono tracking-tight">Autonomous Real Estate Protocol</span>
              </div>
            </Link>

            <p className="mt-5 text-xs sm:text-sm leading-relaxed text-text-secondary max-w-sm">
              Next-generation algorithmic real estate network powering institutional property acquisitions, AI valuations, and seamless smart closures.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 font-mono text-xs text-text-tertiary">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-500 font-semibold">Decentralized Nodes Online (99.98% SLA)</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield size={13} className="text-cyan-400" />
                <span>256-bit AES Cryptographic Escrow</span>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <a
                href={siteConfig.socialLinks.twitter ?? '#'}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-hover text-text-secondary hover:text-cyan-400 hover:border-cyan-500/40 border border-border-default transition-all"
                aria-label="Twitter"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.717L4.89 21.75H1.54l7.73-8.835L.905 2.25h7.386l4.723 6.234L18.244 2.25zm-1.161 17.554h1.893L6.826 4.127H4.728L17.083 19.804z" />
                </svg>
              </a>
              <a
                href={siteConfig.socialLinks.linkedin}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-hover text-text-secondary hover:text-cyan-400 hover:border-cyan-500/40 border border-border-default transition-all"
                aria-label="LinkedIn"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-9h3v9zm-1.5-10.268c-.966 0-1.75-.784-1.75-1.75s.784-1.75 1.75-1.75 1.75.784 1.75 1.75-.784 1.75-1.75 1.75zm13.5 10.268h-3v-4.5c0-1.078-.022-2.472-1.5-2.472-1.5 0-1.732 1.169-1.732 2.381v4.561h-3v-9h2.881v1.233h.039c.401-.761 1.379-1.562 2.841-1.562 3.042 0 3.603 1.997 3.603 4.619v5.314z" />
                </svg>
              </a>
              <a
                href={siteConfig.socialLinks.linkedin}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-hover text-text-secondary hover:text-cyan-400 hover:border-cyan-500/40 border border-border-default transition-all"
                aria-label="Global Network"
              >
                <Globe size={16} />
              </a>
            </div>
          </div>

          <nav aria-label="Platform Matrix">
            <h3 className="mb-4 text-xs font-mono font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
              <Terminal size={12} className="text-cyan-400" /> Platform
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm font-medium">
              {footerLinks.platform.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-cyan-400 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Enterprise Entity">
            <h3 className="mb-4 text-xs font-mono font-bold uppercase tracking-wider text-text-primary">Entity</h3>
            <ul className="space-y-2.5 text-xs sm:text-sm font-medium">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-cyan-400 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="mb-4 text-xs font-mono font-bold uppercase tracking-wider text-text-primary">Intelligence Feed</h3>
            <p className="text-xs text-text-secondary mb-3 leading-relaxed">Receive instant telemetry updates on market yield and off-market opportunities.</p>
            <form className="flex flex-col gap-2.5" onSubmit={(e) => e.preventDefault()}>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  type="email"
                  placeholder="investor@fund.io"
                  className="input pl-9 rounded-xl bg-surface-hover text-xs font-mono"
                />
              </div>
              <button type="submit" className="btn btn-primary w-full justify-center text-xs uppercase tracking-wider font-bold py-2.5">
                <Send size={13} />
                Connect Dispatch
              </button>
            </form>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-border-default/60 pt-8 sm:flex-row text-xs font-mono text-text-tertiary">
          <p>
            &copy; {new Date().getFullYear()} {siteConfig.companyName}. All telemetry reserved.
          </p>

          <div className="flex items-center gap-6">
            <nav aria-label="Legal Protocols" className="flex items-center gap-5">
              {footerLinks.legal.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-cyan-400 transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <a
              href="#top"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-hover hover:bg-cyan-500 hover:text-black border border-border-default transition-all"
              aria-label="Return to zenith"
            >
              <ArrowUp size={14} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

