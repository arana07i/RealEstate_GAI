'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';

interface FAQItemProps {
  item: { q: string; a: string };
}

export function FAQItem({ item }: FAQItemProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="card-premium overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full cursor-pointer items-center justify-between p-6 font-semibold text-text-primary hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        aria-expanded={isOpen}
      >
        <span className="pr-4 text-left">{item.q}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-accent transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
          {isOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="px-6 pb-6">
          <p className="text-text-secondary leading-relaxed">{item.a}</p>
        </div>
      </div>
    </div>
  );
}