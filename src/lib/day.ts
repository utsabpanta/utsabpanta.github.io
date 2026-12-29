/**
 * A bad day for this page. Visitors take parts of it down, each part fails by itself, and the way to
 * reach me moves to one that is still up.
 */
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import type { Point } from './fall';
import { isStill } from './motion';
import { animate, drop, putBack, sweep } from './rubble';

/** What each part is called, and whether there is more than one of it. */
export const parts = {
  header: ['The header'],
  photo: ['The photo'],
  intro: ['The introduction'],
  career: ['The career list'],
  apps: ['The games and apps', 'are'],
  lead: ['“How I lead”'],
  build: ['“What I build”'],
  writing: ['The writing'],
  contact: ['The contact details', 'are'],
  footer: ['The footer'],
} as const satisfies Record<string, readonly [string, 'are'?]>;

export type PartId = keyof typeof parts;
export const total = Object.keys(parts).length;

export interface Day {
  phase: 'off' | 'breaking' | 'back';
  /** What visitors have hit. */
  broken: PartId[];
  /** What was really seen to fail, by the boundary around it. */
  down: PartId[];
  /** Where the name and the email button are now. Null once nothing is left to hold them. */
  home: PartId | null;
  /** Whether the last failure made them move. */
  moved: boolean;
  /** How the last one ended: how many parts were down, and how long the page took to repair. */
  last: { broke: number; ms: number };
}
const CALM: Day = {
  phase: 'off',
  broken: [],
  down: [],
  home: 'intro',
  moved: false,
  last: { broke: 0, ms: 0 },
};

let day = CALM;
let timer = 0;
const listeners = new Set<() => void>();
function set(change: Partial<Day>) {
  day = { ...day, ...change };
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useDay = () =>
  useSyncExternalStore(
    subscribe,
    () => day,
    () => CALM
  );

const all = () => [...document.querySelectorAll<HTMLElement>('[data-part]')];
const find = (id: string) => document.querySelector<HTMLElement>(`[data-part="${id}"]`);

/** The first part that can hold the way to reach me, and best of all one that can be seen. */
function nextHome(down: PartId[]): PartId | null {
  const up = all().filter(({ dataset }) => !down.includes(dataset.part as PartId));
  const seen = up.find((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    return bottom > 90 && top < window.innerHeight - 220;
  });
  return ((seen ?? up[0])?.dataset.part as PartId | undefined) ?? null;
}

/** A boundary reports what it caught. That, and not the press, is what counts. */
export function report(id: PartId) {
  if (day.down.includes(id)) return;
  const down = [...day.down, id];
  const home = day.home && !down.includes(day.home) ? day.home : nextHome(down);
  set({ down, home, moved: home !== day.home });
  if (down.length < total) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(comeBack, isStill() ? 1800 : 3200);
}

type Places = Map<string, DOMRect>;
const LIFE = 'life';
const placesNow = (): Places =>
  new Map([
    ...all().map((el): [string, DOMRect] => [el.dataset.part!, el.getBoundingClientRect()]),
    ...[...document.querySelectorAll('[data-life]')].map((el): [string, DOMRect] => [
      LIFE,
      el.getBoundingClientRect(),
    ]),
  ]);

/** What is still up closes the gap, and the email button flies to its new place. */
function glide(before: Places) {
  const after = placesNow();
  const ways = new Map(
    [...after].flatMap(([id, now]) => {
      const was = before.get(id);
      return was ? [[id, { x: was.left - now.left, y: was.top - now.top }] as const] : [];
    })
  );
  const go = (el: Element, x: number, y: number) =>
    (x || y) &&
    animate(el, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
      duration: 460,
      easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
    });
  for (const el of all()) {
    const way = ways.get(el.dataset.part!);
    if (way) go(el, way.x, way.y);
  }
  const life = document.querySelector('[data-life]');
  const way = ways.get(LIFE);
  if (!life || !way) return;
  // It is carried along by the part that it is in.
  const part = life.closest<HTMLElement>('[data-part]')?.dataset.part;
  const carried = (part && ways.get(part)) || { x: 0, y: 0 };
  go(life, way.x - carried.x, way.y - carried.y);
}

export function breakPart(id: PartId, hit?: Point) {
  const el = find(id);
  if (day.phase !== 'breaking' || day.broken.includes(id) || !el) return;
  const moving = !isStill();
  const before = moving ? placesNow() : null;
  if (moving) {
    const { left, top, width, height } = el.getBoundingClientRect();
    try {
      drop(id, el, hit ?? { x: left + width / 2, y: top + Math.min(height, 500) / 2 });
    } catch {
      // The falling is only for show. The part goes down either way.
      sweep();
    }
  }
  flushSync(() => set({ broken: [...day.broken, id] }));
  if (before) glide(before);
}

/** One after the other, from the top. The rest of the page comes up to meet it. */
export function breakRest() {
  window.clearTimeout(timer);
  const next = all().find(({ dataset }) => !day.broken.includes(dataset.part as PartId));
  if (!next || day.phase !== 'breaking') return;
  breakPart(next.dataset.part as PartId);
  if (day.down.length < total) timer = window.setTimeout(breakRest, isStill() ? 60 : 260);
}

export function startBreaking() {
  window.clearTimeout(timer);
  sweep();
  window.scrollTo({ top: 0, behavior: isStill() ? 'auto' : 'smooth' });
  set({ ...CALM, phase: 'breaking' });
}

/** Puts back what is down, and measures it. What never failed is left alone. */
export function comeBack() {
  window.clearTimeout(timer);
  const broke = day.down.length;
  if (day.phase !== 'breaking') return;
  if (!broke) return leave();
  const start = performance.now();
  flushSync(() => set({ broken: [], down: [], home: 'intro' }));
  const ms = performance.now() - start;
  window.scrollTo({ top: 0, behavior: 'auto' });
  set({ phase: 'back', last: { broke, ms } });
  if (isStill()) sweep();
  else putBack(find);
}

export function leave() {
  window.clearTimeout(timer);
  sweep();
  if (day.phase !== 'off') set(CALM);
}
