'use client';
import { useState } from 'react';
import { CheckIcon, CopyIcon, LinkIcon } from './icons';

/** Copies `text`, or the page's own URL (no query: it can carry what was pasted) when `text` is omitted. */
export function CopyButton({ text, label, className, ariaLabel }: { text?: string; label: string; className: string; ariaLabel?: string }) {
  const [done, setDone] = useState(false);
  const Icon = done ? CheckIcon : text === undefined ? LinkIcon : CopyIcon;
  return (
    <button
      type="button"
      className={className}
      data-done={done || undefined}
      aria-label={ariaLabel}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text ?? `${window.location.origin}${window.location.pathname}`);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {}
      }}
    >
      <span aria-live="polite">{done ? 'Copied' : label}</span>
      <Icon />
    </button>
  );
}
