import { useEffect, useState } from 'react';
import { isStill } from './motion';

/** A picture arrives whole. Anything else arrives part by part, and a list row by row. */
const PARTS = '[data-reveal="most"], [data-reveal=""] > :not(ul), [data-reveal=""] > ul > li';

/**
 * Marks what is still below the window, and lets it play its entrance once it scrolls into view.
 * Anything already on screen is left alone, and without JavaScript nothing is ever hidden.
 */
export function useEntrances(page: string) {
  useEffect(() => {
    if (isStill()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        let together = 0;
        for (const { isIntersecting, intersectionRatio, boundingClientRect, target } of entries) {
          const { dataset, style } = target as HTMLElement;
          // Jumped over: it's just there when the reader scrolls back up.
          if (boundingClientRect && boundingClientRect.top < 0) {
            delete dataset.motion;
            observer.unobserve(target);
            continue;
          }
          // A picture that puts itself together waits until enough of it can be seen.
          if (!isIntersecting || (dataset.reveal === 'most' && intersectionRatio < 0.35)) continue;
          // Rows that come into view at once follow each other. One that comes alone doesn't wait.
          style.setProperty('--n', String(Math.min(5, together++)));
          dataset.motion = 'play';
          observer.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: [0, 0.35] }
    );
    document.querySelectorAll<HTMLElement>(PARTS).forEach((el) => {
      const { top, height } = el.getBoundingClientRect();
      const needed = el.dataset.reveal === 'most' ? height * 0.35 : 0;
      if (height === 0 || top + needed < window.innerHeight * 0.9) return;
      el.dataset.motion = 'wait';
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, [page]);
}

/** The id of the last section whose top has passed the upper third of the screen. */
export function useCurrentSection(ids: string[]) {
  const [current, setCurrent] = useState('');
  const key = ids.join();

  useEffect(() => {
    const sections = key.split(',').filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      const passed = sections.filter((id) => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top <= line;
      });
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setCurrent((atEnd ? sections.at(-1) : passed.at(-1)) ?? '');
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [key]);

  return current;
}
