'use client';
import { useState } from 'react';
import { CopyIcon } from './icons';

/** Copies `text`, or the current page URL when `text` is omitted. */
export function CopyButton({ text, label, className, ariaLabel, icon }: { text?: string; label: string; className: string; ariaLabel?: string; icon?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text ?? window.location.href);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {}
      }}
    >
      {done ? 'Copied' : label}
      {icon && <CopyIcon />}
    </button>
  );
}
