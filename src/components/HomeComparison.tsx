'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function HomeComparison({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const comparison = ref.current;
    if (!comparison || typeof IntersectionObserver === 'undefined') return;

    const threshold = 0.75;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry || entry.intersectionRatio < threshold) return;

      comparison.dataset.inView = 'true';
      observer.disconnect();
    }, { threshold });

    observer.observe(comparison);
    return () => observer.disconnect();
  }, []);

  return <div className="sl-home-comparison" ref={ref}>{children}</div>;
}
