'use client';
import { useEffect } from 'react';

const HINTS = ['Try $TRUMP', 'Try a pump.fun link', 'Try a token address', 'Try a wallet address'];

/** Rotates the home search's placeholder through the kinds of input it accepts, while it is empty and idle. */
export function PlaceholderCycle({ inputId }: { inputId: string }) {
  useEffect(() => {
    const input = document.getElementById(inputId) as HTMLInputElement | null;
    if (!input || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const original = input.placeholder;
    let n = 0;
    const id = setInterval(() => {
      if (document.hidden || input.value || document.activeElement === input) return;
      input.placeholder = HINTS[n++ % HINTS.length];
    }, 2600);
    return () => { clearInterval(id); input.placeholder = original; };
  }, [inputId]);
  return null;
}
