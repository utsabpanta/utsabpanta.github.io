import { useState } from 'react';
import type { Frame } from '../data/open';

/** Pictures of one thing, one at a time. */
export default function Reel({ frames, of, href }: { frames: Frame[]; of: string; href: string }) {
  const [shown, setShown] = useState(0);
  /** The one before stays underneath, so that nothing dark shows through while they change. */
  const [before, setBefore] = useState(0);
  const [loaded, setLoaded] = useState([0]);
  /** The other pictures load when someone wants them, not with the page. */
  const [wanted, setWanted] = useState(false);
  const [asked, setAsked] = useState(false);

  const go = (by: number) => {
    setWanted(true);
    setAsked(true);
    setBefore(shown);
    setShown((shown + by + frames.length) % frames.length);
  };

  return (
    <div className="reel" onPointerEnter={() => setWanted(true)} onFocus={() => setWanted(true)}>
      <a className="reel__picture" href={href} tabIndex={-1} aria-hidden>
        {frames.map(
          ({ src, name }, i) =>
            (i === 0 || wanted) && (
              <img
                key={name}
                src={src}
                alt=""
                width={960}
                height={540}
                loading={i === 0 ? 'lazy' : undefined}
                onLoad={() => setLoaded((all) => [...all, i])}
                className={
                  i === shown && loaded.includes(i)
                    ? 'is-shown'
                    : i === before
                      ? 'is-under'
                      : undefined
                }
              />
            )
        )}
      </a>
      <div className="reel__stops" role="group" aria-label={`Pictures of ${of}`}>
        <button type="button" aria-label="Previous picture" onClick={() => go(-1)}>
          <svg viewBox="0 0 20 20" aria-hidden>
            <path d="M12.5 4 6.5 10l6 6" />
          </svg>
        </button>
        <button type="button" aria-label="Next picture" onClick={() => go(1)}>
          <svg viewBox="0 0 20 20" aria-hidden>
            <path d="m7.5 4 6 6-6 6" />
          </svg>
        </button>
        <span aria-hidden>
          {frames[shown].name}, {shown + 1} of {frames.length}
        </span>
        {/* One that was asked for is described. */}
        <p className="sr-only" aria-live={asked ? 'polite' : 'off'}>
          {frames[shown].says}
        </p>
      </div>
    </div>
  );
}
