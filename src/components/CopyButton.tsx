'use client';
import { useState } from 'react';
import { CheckIcon, CopyIcon, LinkIcon } from './icons';

/** Copies `text`, or the current page URL when `text` is omitted. */
export function CopyButton({ text, label, className, ariaLabel }: { text?: string; label: string; className: string; ariaLabel?: string }) {
  const [done, setDone] = useState(false);
  const Icon = done ? CheckIcon : text === undefined ? LinkIcon : CopyIcon;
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
      <span aria-live="polite">{done ? 'Copied' : label}</span>
      <Icon />
    </button>
  );
}
