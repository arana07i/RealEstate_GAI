'use client';

import { useState } from 'react';
import { Plus, Minus, HelpCircle } from 'lucide-react';

interface FAQItemProps {
  item: { q: string; a: string };
}

export function FAQItem({ item }: FAQItemProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={`card-premium overflow-hidden transition-all duration-300 ${isOpen ? 'border-cyan-500/40 bg-surface-hover/50' : 'hover:border-border-hover'}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full cursor-pointer items-center justify-between p-5 sm:p-6 text-left font-bold text-text-primary hover:text-cyan-500 dark:hover:text-cyan-400 focus-visible:outline-none transition-colors"
        aria-expanded={isOpen}
      >
        <span className="flex items-center gap-3 pr-4 text-sm sm:text-base">
          <HelpCircle size={16} className={`shrink-0 transition-colors ${isOpen ? 'text-cyan-400' : 'text-text-tertiary'}`} />
          {item.q}
        </span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all ${
          isOpen ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-surface-hover border-border-default text-text-secondary'
        }`}>
          {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="px-5 sm:px-6 pb-6 pt-0 border-t border-border-default/40 mt-1">
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed pt-4 font-normal">{item.a}</p>
        </div>
      </div>
    </div>
  );
}
