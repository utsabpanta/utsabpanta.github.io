import { useState } from 'react';
import type { Frame } from '../data/open';
import { useMotion } from '../lib/motion';

/** Pictures of one thing. They take turns while the pointer is on them, until one is picked. */
export default function Reel({ frames, of, href }: { frames: Frame[]; of: string; href: string }) {
  const [shown, setShown] = useState(0);
  /** The one before stays underneath, so that nothing dark shows through while they change. */
  const [before, setBefore] = useState(0);
  const [loaded, setLoaded] = useState([0]);
  const [picked, setPicked] = useState(false);
  const [pointed, setPointed] = useState(false);
  /** The other pictures load when someone wants them, not with the page. */
  const [wanted, setWanted] = useState(false);
  const running = useMotion() && pointed && !picked && loaded.includes(shown);

  const show = (to: number) => {
    if (to === shown) return;
    setBefore(shown);
    setShown(to);
  };
  const next = () => running && show((shown + 1) % frames.length);

  return (
    <div
      className="reel"
      onPointerEnter={({ pointerType }) => {
        setWanted(true);
        setPointed(pointerType === 'mouse');
      }}
      onPointerLeave={() => setPointed(false)}
      onFocus={() => setWanted(true)}
    >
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
        {frames.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={i === shown}
            onClick={() => {
              setPicked(true);
              setWanted(true);
              show(i);
            }}
          >
            {i === shown && (
              <i className={running ? 'is-running' : undefined} onAnimationEnd={next} />
            )}
          </button>
        ))}
        <span aria-hidden>{frames[shown].name}</span>
        {/* The pictures that change by themselves stay quiet. One that was asked for is described. */}
        <p className="sr-only" aria-live={picked ? 'polite' : 'off'}>
          {frames[shown].says}
        </p>
      </div>
    </div>
  );
}
