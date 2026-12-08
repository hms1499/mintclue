import type { ReactNode } from 'react';
import { ChevronRightIcon } from './icons';

export function DisclosureSummary({ children }: { children: ReactNode }) {
  return <summary><ChevronRightIcon /><span>{children}</span></summary>;
}
