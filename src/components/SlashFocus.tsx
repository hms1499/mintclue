'use client';
import { useEffect } from 'react';

/** Pressing "/" anywhere outside a text field focuses the search box, as in explorers. */
export function SlashFocus() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea, select, [contenteditable]')) return;
      const input = document.querySelector<HTMLInputElement>('form[role=search] input[name=q]');
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
}
