"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Lightweight CSS-based page transition using native CSS animations
// instead of framer-motion to reduce bundle size and render overhead
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isFirstMount, setIsFirstMount] = useState(true);

  useEffect(() => {
    setIsFirstMount(false);
  }, []);

  // Use CSS animations instead of framer-motion for page transitions
  // This reduces bundle size by ~50KB and eliminates unnecessary JS re-renders
  return (
    <div
      key={pathname}
      className={`page-transition ${isFirstMount ? 'page-transition-first' : 'page-transition-enter'}`}
    >
      {children}
    </div>
  );
}
