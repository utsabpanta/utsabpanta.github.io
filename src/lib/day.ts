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
  /** What failed without anyone's help. Nobody can break it again, and nobody puts it back. */
  lost: PartId[];
  /** Where the name and the email button are now. Null once nothing is left to hold them. */
  home: PartId | null;
  /** Whether the last failure made them move. */
  moved: boolean;
  /** The rest is going down by itself. */
  rest: boolean;
  /** How the last one ended: how many parts were down, and how long the page took to repair. */
  last: { broke: number; ms: number };
}
const CALM: Day = {
  phase: 'off',
  broken: [],
  down: [],
  lost: [],
  home: 'intro',
  moved: false,
  rest: false,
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

/** The button that started it falls too, and comes back. */
const START = 'start';
let starter: HTMLElement | null = null;
/** Where the page was scrolled to then. */
let place = 0;
/** Presses that come sooner than this were meant for what was there before. */
let quietUntil = 0;
export const isQuiet = () => performance.now() < quietUntil;
const hush = (ms: number) => {
  quietUntil = performance.now() + ms;
};
/** The same for the buttons in the bar, which change places. */
let barQuietUntil = 0;
export const isBarQuiet = () => performance.now() < barQuietUntil;
const hushBar = () => {
  barQuietUntil = performance.now() + 500;
};

/** How many parts there are to break, and whether any is left. */
export const partsIn = ({ lost }: Day) => total - lost.length;
export const isAllDown = (now: Day) => now.down.length === partsIn(now);

/** The header first, since it is always in view. Then a part with its top in sight, or one that
    fills the window, where the button stays at the top. */
function nextHome(down: PartId[]): PartId | null {
  const up = all().filter(({ dataset }) => !down.includes(dataset.part as PartId));
  // The photo is too small to hold anything.
  const able = up.filter(({ dataset }) => dataset.part !== 'photo');
  const best =
    able.find(({ dataset }) => dataset.part === 'header') ??
    able.find((el) => {
      const { top } = el.getBoundingClientRect();
      return top > -40 && top < window.innerHeight - 260;
    }) ??
    able.find((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return top < window.innerHeight - 260 && bottom > 160;
    }) ??
    able[0];
  return (best?.dataset.part as PartId | undefined) ?? null;
}

/** A boundary reports what it caught. That, and not the press, is what counts. */
export function report(id: PartId, planned: boolean) {
  if (day.down.includes(id) || day.lost.includes(id)) return;
  const down = planned ? [...day.down, id] : day.down;
  const lost = planned ? day.lost : [...day.lost, id];
  const gone = [...down, ...lost];
  const home = day.home && !gone.includes(day.home) ? day.home : nextHome(gone);
  set({ down, lost, home, moved: home !== day.home });
  if (day.phase !== 'breaking' || !isAllDown(day)) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(comeBack, isStill() ? 3000 : 5000);
}

type Places = Map<string, DOMRect>;
const LIFE = 'life';
const GLIDE = 460;
const EASE = 'cubic-bezier(0.3, 0, 0.1, 1)';
const placesNow = (): Places =>
  new Map([
    ...all().map((el): [string, DOMRect] => [el.dataset.part!, el.getBoundingClientRect()]),
    ...[...document.querySelectorAll('[data-life]')].map((el): [string, DOMRect] => [
      LIFE,
      el.getBoundingClientRect(),
    ]),
  ]);

/** Everything whole again, but for what failed by itself. */
const calm = (): Day => ({
  ...CALM,
  lost: day.lost,
  home: day.lost.includes('intro') ? nextHome(day.lost) : 'intro',
});

let gliding: Animation[] = [];

/** The navy behind the introduction isn't a part, so it is drawn on until the page has closed up. */
function foldBand(height: number, before: DOMRect) {
  const now = before.top + height;
  const lost = before.height - height;
  if (lost <= 0) return;
  const band = document.createElement('div');
  band.className = 'intro-band';
  band.style.top = `${now + window.scrollY}px`;
  band.style.height = `${lost}px`;
  document.body.append(band);
  const one = animate(band, [{ transform: 'none' }, { transform: 'scaleY(0)' }], {
    duration: GLIDE,
    easing: EASE,
  });
  window.setTimeout(() => band.remove(), one ? GLIDE : 0);
}

/** What is still up closes the gap, and the email button flies to its new place. */
function glide(before: Places) {
  const after = placesNow();
  const ways = new Map(
    [...after].flatMap(([id, now]) => {
      const was = before.get(id);
      return was ? [[id, { x: was.left - now.left, y: was.top - now.top }] as const] : [];
    })
  );
  const go = (el: Element, x: number, y: number) => {
    if (!x && !y) return;
    const one = animate(el, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
      duration: GLIDE,
      easing: EASE,
    });
    if (one) gliding.push(one);
  };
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
  const intro = document.querySelector('.intro');
  const band = intro?.getBoundingClientRect();
  if (moving) {
    const { left, top, width, height } = el.getBoundingClientRect();
    try {
      drop(id, el, hit ?? { x: left + width / 2, y: top + Math.min(height, 500) / 2 });
    } catch {
      // The falling is only for show. The part goes down either way.
      sweep();
    }
  }
  // A glide that was still going on starts again from where it had got to.
  gliding.forEach((one) => one.cancel());
  gliding = [];
  flushSync(() => set({ broken: [...day.broken, id] }));
  if (before) glide(before);
  if (before && intro && band) foldBand(intro.getBoundingClientRect().height, band);
  hush(200);
}

/** One after the other, from the top. The rest of the page comes up to meet it. */
export function breakRest() {
  const next = all().find(({ dataset }) => !day.broken.includes(dataset.part as PartId));
  if (!next || day.phase !== 'breaking') return;
  window.clearTimeout(timer);
  if (!day.rest) {
    hushBar();
    set({ rest: true });
  }
  breakPart(next.dataset.part as PartId);
  if (!isAllDown(day)) timer = window.setTimeout(breakRest, isStill() ? 60 : 260);
}

/** It starts where the visitor is, and the first thing to fall is the button they pressed. */
export function startBreaking(button?: HTMLElement) {
  window.clearTimeout(timer);
  sweep();
  if (button) starter = button;
  place = window.scrollY;
  hush(450);
  hushBar();
  flushSync(() => set({ ...calm(), phase: 'breaking' }));
  if (isStill() || !button) return;
  const { left, top, width, height } = button.getBoundingClientRect();
  try {
    drop(START, button, { x: left + width / 2, y: top + height });
    button.style.visibility = 'hidden';
  } catch {
    sweep();
  }
}

/** The button is there again. It may have been drawn anew with the part that it's in. */
function showStarter() {
  if (!starter?.isConnected) starter = document.querySelector<HTMLElement>('.break-it');
  starter?.style.removeProperty('visibility');
}

/** Puts back what is down, and measures it. What never failed is left alone. */
export function comeBack() {
  window.clearTimeout(timer);
  if (day.phase !== 'breaking') return;
  const broke = day.down.length;
  if (!broke) return leave();
  const last = day.down.at(-1)!;
  const start = performance.now();
  flushSync(() => set({ ...calm(), phase: 'breaking' }));
  const ms = performance.now() - start;
  flushSync(() => set({ phase: 'back', last: { broke, ms } }));
  hushBar();
  // Back to where it started, or to the part that fell last if that would be out of sight.
  window.scrollTo({ top: place, behavior: 'auto' });
  const box = find(last)?.getBoundingClientRect();
  if (broke < partsIn(day) && box && (box.bottom < 120 || box.top > window.innerHeight - 260)) {
    window.scrollBy({ top: box.top - 100, behavior: 'auto' });
  }
  showStarter();
  if (isStill()) sweep();
  else putBack((id) => (id === START ? starter : find(id)));
}

export function leave() {
  window.clearTimeout(timer);
  sweep();
  if (day.phase === 'off') return;
  set(calm());
  showStarter();
  // The keyboard goes back to where it came from.
  starter?.focus({ preventScroll: true });
}
