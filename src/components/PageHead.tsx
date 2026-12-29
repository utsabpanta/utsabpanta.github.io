import type { ReactNode } from 'react';
import Mark from './Mark';

/** The top of every page but the home page, on the same navy, with the drawing that goes with it. */
export default function PageHead({ mark, children }: { mark?: string; children: ReactNode }) {
  return (
    <header className="page-head">
      <div className="wrap">
        <div>{children}</div>
        {mark && <Mark name={mark} />}
      </div>
    </header>
  );
}
