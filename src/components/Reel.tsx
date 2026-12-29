import { useEffect, useRef, useState } from 'react';
import type { Frame } from '../data/open';
import { useMotion } from '../lib/motion';

/** Pictures of one thing. They take turns while they can be seen, until the reader picks one. */
export default function Reel({ frames, of, href }: { frames: Frame[]; of: string; href: string }) {
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState(false);
  const [inView, setInView] = useState(false);
  /** The other pictures load when the reader gets here, not with the page. */
  const [near, setNear] = useState(false);
  const running = useMotion() && inView && !picked;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        setInView(isIntersecting);
        if (isIntersecting) setNear(true);
      },
      { threshold: 0.4 }
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="reel" ref={box}>
      <a className="reel__picture" href={href} tabIndex={-1} aria-hidden>
        {frames.map(
          ({ src, name }, i) =>
            (i === 0 || near) && (
              <img
                key={name}
                src={src}
                alt=""
                width={960}
                height={540}
                loading="lazy"
                className={i === shown ? 'is-shown' : undefined}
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
              setShown(i);
            }}
          >
            {i === shown && (
              <i
                className={running ? 'is-running' : undefined}
                onAnimationEnd={() => running && setShown((shown + 1) % frames.length)}
              />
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
