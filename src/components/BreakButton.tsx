import type { ReactNode } from 'react';
import { startBreaking } from '../lib/day';

export default function BreakButton({ plain, children }: { plain?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      className={plain ? 'text-button break-it' : 'button button--line break-it'}
      onClick={startBreaking}
    >
      {children}
    </button>
  );
}
