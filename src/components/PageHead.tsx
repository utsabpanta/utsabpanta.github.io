import type { ReactNode } from 'react';
import Traffic from './Traffic';

/** The top of every page but the home page, on the same navy and with the same traffic behind it. */
export default function PageHead({ children }: { children: ReactNode }) {
  return (
    <header className="page-head">
      <Traffic />
      <div className="wrap" data-solid-parts>
        {children}
      </div>
    </header>
  );
}
