'use client';

import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { Send, Mail, Globe } from 'lucide-react';

const footerLinks = {
  platform: [
    { href: '/#features', label: 'Features' },
    { href: '/#pricing', label: 'Pricing' },
    { href: '/#testimonials', label: 'Stories' },
    { href: '/onboarding', label: 'Get Started' },
  ],
  company: [
    { href: '/#features', label: 'About the platform' },
    { href: `mailto:${siteConfig.email}`, label: 'Contact support' },
    { href: '/onboarding', label: 'Partner with us' },
  ],
  legal: [
    { href: '/privacy', label: 'Privacy Policy' },
    { href: '/terms', label: 'Terms of Service' },
  ],
};

export function Footer() {
  return (
    <footer className="relative bg-surface text-text-secondary">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 md:gap-10 lg:gap-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-4 transition-transform hover:scale-105">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-base font-bold text-primary-dark">
                PH
              </span>
              <span>
                <span className="block text-lg font-bold text-text-primary">{siteConfig.name}</span>
                <span className="block text-sm text-text-secondary">Real Estate Platform</span>
              </span>
            </Link>
            <p className="mt-5 text-sm leading-relaxed">
              Your trusted partner for premium real estate solutions — connecting buyers and sellers worldwide.
            </p>

            <div className="mt-8 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm">
                <svg className="h-4 w-4 text-success" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Licensed & Certified
              </div>
              <div className="flex items-center gap-2 text-sm">
                <svg className="h-4 w-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.069-3.292a1 1 0 00-.364-1.118L2.78 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Trusted Platform
              </div>
            </div>

<div className="mt-8 flex items-center gap-4">
               <a
                 href={siteConfig.socialLinks.twitter ?? '#'}
                 className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-elevated text-text-secondary hover:bg-accent hover:text-primary-dark transition-all"
                 aria-label="Twitter"
               >
                 <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                   <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.717L4.89 21.75H1.54l7.73-8.835L.905 2.25h7.386l4.723 6.234L18.244 2.25zm-1.161 17.554h1.893L6.826 4.127H4.728L17.083 19.804z" />
                 </svg>
               </a>
               <a
                 href={siteConfig.socialLinks.linkedin}
                 className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-elevated text-text-secondary hover:bg-accent hover:text-primary-dark transition-all"
                 aria-label="LinkedIn"
               >
                 <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                   <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-9h3v9zm-1.5-10.268c-.966 0-1.75-.784-1.75-1.75s.784-1.75 1.75-1.75 1.75.784 1.75 1.75-.784 1.75-1.75 1.75zm13.5 10.268h-3v-4.5c0-1.078-.022-2.472-1.5-2.472-1.5 0-1.732 1.169-1.732 2.381v4.561h-3v-9h2.881v1.233h.039c.401-.761 1.379-1.562 2.841-1.562 3.042 0 3.603 1.997 3.603 4.619v5.314z" />
                 </svg>
               </a>
               <a
                 href={siteConfig.socialLinks.linkedin}
                 className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-elevated text-text-secondary hover:bg-accent hover:text-primary-dark transition-all"
                 aria-label="Website"
               >
                 <Globe size={20} />
               </a>
             </div>
          </div>

          <nav aria-label="Platform">
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-text-primary">Platform</h3>
            <ul className="space-y-3 text-base">
              {footerLinks.platform.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-accent transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-text-primary">Company</h3>
            <ul className="space-y-3 text-base">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-accent transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-text-primary">Newsletter</h3>
            <p className="text-sm mb-4">Subscribe for market insights and property alerts.</p>
            <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type="email"
                  placeholder="Your email"
                  className="input pl-10 rounded-lg bg-surface-elevated"
                />
              </div>
              <button type="submit" className="btn btn-primary w-full justify-center">
                <Send size={16} />
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-6 border-t border-border pt-8 md:flex-row">
          <p className="text-sm">
            &copy; {new Date().getFullYear()} {siteConfig.companyName}. All rights reserved.
          </p>

          <div className="flex items-center gap-8">
            <nav aria-label="Legal" className="flex items-center gap-6">
              {footerLinks.legal.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm hover:text-accent transition-colors duration-200"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <a href="#top" className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-elevated hover:bg-accent hover:text-primary-dark transition-all duration-200" aria-label="Back to top">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
