import type { ReactNode } from 'react';
import { startBreaking } from '../lib/day';

export default function BreakButton({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="button button--line break-it"
      onClick={({ currentTarget }) => startBreaking(currentTarget)}
    >
      {children}
    </button>
  );
}
