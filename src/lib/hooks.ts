import { useEffect, useState, type RefObject } from 'react';
import { isStill, useMotion } from './motion';

/**
 * Lets a diagram that is still below the window put itself together once enough of it can be seen.
 * Words are never hidden, and without JavaScript nothing is.
 */
export function useEntrances(page: string) {
  useEffect(() => {
    if (isStill()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, boundingClientRect, target } of entries) {
          const { dataset } = target as HTMLElement;
          // Jumped over: it's just there when the reader scrolls back up.
          if (boundingClientRect.top < 0) delete dataset.motion;
          else if (isIntersecting) dataset.motion = 'play';
          else continue;
          observer.unobserve(target);
        }
      },
      { threshold: 0.35 }
    );
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      const { top, height } = el.getBoundingClientRect();
      if (height === 0 || top + height * 0.35 < window.innerHeight) return;
      el.dataset.motion = 'wait';
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, [page]);
}

/** True while something may move by itself: it's in view, the tab is open and motion is on. */
export function useActive(ref: RefObject<Element>, share = 0.4) {
  const moving = useMotion();
  const [seen, setSeen] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setSeen(entries.at(-1)!.isIntersecting),
      { threshold: share }
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref, share]);
  useEffect(() => {
    const onChange = () => setOpen(!document.hidden);
    onChange();
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return moving && seen && open;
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

/** True once the dark top of the page has scrolled away under the header. */
export function usePastTop(page: string) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = document.querySelector('.intro, .page-head');
      setPast(!!top && top.getBoundingClientRect().bottom < 64);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [page]);

  return past;
}
