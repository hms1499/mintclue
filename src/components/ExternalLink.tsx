import type { ComponentPropsWithoutRef } from 'react';
import { ExternalLinkIcon } from './icons';

export function ExternalLink({ children, className, rel = 'noreferrer', ...props }: ComponentPropsWithoutRef<'a'>) {
  return (
    <a {...props} className={className ? `sl-external ${className}` : 'sl-external'} rel={rel}>
      {children}<ExternalLinkIcon />
    </a>
  );
}
