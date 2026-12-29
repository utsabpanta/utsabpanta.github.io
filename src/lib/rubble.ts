/** Takes a part of the page to pieces, drops them, and puts them back where they came from. */
import { fall, newHeap, type Box, type Heap, type Point, type Step } from './fall';

/** What each part may fall into, and all of them together. */
const EACH = 60;
const ALL = 340;
const BACK = 640;

interface Piece {
  el: HTMLElement;
  box: Box;
  /** From the corner of its part. */
  inPart: Point;
  /** How tall the window was. Its bottom is where everything is counted from. */
  tall: number;
}
interface Fallen {
  id: string;
  pieces: Piece[];
}

let layer: HTMLElement | null = null;
let heap: Heap | null = null;
let fallen: Fallen[] = [];
/** What is on its way back, so that it can be called off. */
let returning: { pile: HTMLElement; running: Animation[] } | null = null;

/** Not every browser has it, and without it things are simply where they belong. */
export const animate = (
  el: Element,
  frames: Keyframe[],
  options: KeyframeAnimationOptions
): Animation | undefined => el.animate?.(frames, options);

/** What fixed things call the bottom, which a phone's own bars and zooming can move. */
const bottomOf = (el: HTMLElement | null) =>
  el?.getBoundingClientRect().bottom ?? window.innerHeight;
/** The bar may still be on its way in, so its height counts and not its place. */
const barTop = () =>
  bottomOf(layer) - (document.querySelector<HTMLElement>('.breakbar')?.offsetHeight ?? 0);
const inView = ({ left, top, width, height }: Box) =>
  width > 1 &&
  height > 1 &&
  top + height > 0 &&
  top < window.innerHeight &&
  left + width > 0 &&
  left < window.innerWidth;

const isClear = (color: string) => color === 'transparent' || /,\s*0\)$|\/\s*0\)$/.test(color);

/** Every piece takes the color that it was printed on along with it. */
function paperOf(el: Element | null): string {
  for (let at = el; at; at = at.parentElement) {
    const { backgroundColor } = getComputedStyle(at);
    if (!isClear(backgroundColor)) return backgroundColor;
  }
  return 'transparent';
}

const names = ['page', 'panel', 'card', 'ink', 'soft', 'line', 'edge', 'accent', 'fault', 'band'];

function pieceAt(box: Box, like: Element) {
  const el = document.createElement('div');
  el.className = 'rubble__piece';
  const look = getComputedStyle(like);
  Object.assign(el.style, {
    left: `${box.left}px`,
    // Counted from the bottom, where the heap is.
    top: `${box.top - bottomOf(layer)}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    color: look.color,
    lineHeight: `${box.height}px`,
    fontFamily: look.fontFamily,
    fontSize: look.fontSize,
    fontWeight: look.fontWeight,
    letterSpacing: look.letterSpacing,
  });
  return el;
}

const clip = (a: Box, b: Box): Box => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return {
    left,
    top,
    width: Math.min(a.left + a.width, b.left + b.width) - left,
    height: Math.min(a.top + a.height, b.top + b.height) - top,
  };
};

/** A picture comes apart in tiles. */
function tilesOf(img: HTMLImageElement): [Box, HTMLElement][] {
  const look = getComputedStyle(img);
  if (look.opacity === '0') return [];
  const whole = img.getBoundingClientRect();
  const seen = clip(whole, img.parentElement!.getBoundingClientRect());
  const size = Math.max(44, Math.sqrt((seen.width * seen.height) / 14));
  const columns = Math.max(1, Math.round(seen.width / size));
  const rows = Math.max(1, Math.round(seen.height / size));
  return Array.from({ length: columns * rows }, (_, i) => {
    const box = {
      left: seen.left + ((i % columns) * seen.width) / columns,
      top: seen.top + (Math.floor(i / columns) * seen.height) / rows,
      width: seen.width / columns,
      height: seen.height / rows,
    };
    const el = pieceAt(box, img);
    const copy = img.cloneNode() as HTMLImageElement;
    copy.removeAttribute('class');
    copy.loading = 'eager';
    Object.assign(copy.style, {
      position: 'absolute',
      left: `${whole.left - box.left}px`,
      top: `${whole.top - box.top}px`,
      width: `${whole.width}px`,
      height: `${whole.height}px`,
      maxWidth: 'none',
      objectFit: look.objectFit,
      filter: look.filter,
    });
    el.append(copy);
    return [box, el];
  });
}

/** Things that would make no sense in pieces. */
const WHOLE = 'svg, .button, .lanes__track b, .news__new';

function wholeOf(source: Element): [Box, HTMLElement] {
  const box = source.getBoundingClientRect();
  const el = pieceAt(box, source);
  const look = getComputedStyle(source);
  if (source instanceof SVGElement) {
    for (const name of names) {
      el.style.setProperty(`--${name}`, look.getPropertyValue(`--${name}`));
    }
    const copy = source.cloneNode(true) as SVGElement;
    Object.assign(copy.style, { display: 'block', width: '100%', height: '100%' });
    el.append(copy);
  } else {
    el.textContent = source.textContent;
    el.style.textAlign = 'center';
    el.style.border = look.border;
    el.style.boxShadow = look.boxShadow;
    el.style.lineHeight = `${box.height - 2 * parseFloat(look.borderTopWidth || '0')}px`;
  }
  // Under the pointer it is still changing to its other colors, so it takes both of them now.
  if (source.matches('.button:hover')) {
    el.style.background = look.getPropertyValue('--fill');
    el.style.color = look.getPropertyValue('--on-fill');
  } else {
    el.style.background = paperOf(source);
  }
  return [box, el];
}

interface Word {
  box: Box;
  text: string;
  parent: Element;
}

function wordsOf(node: Text): Word[] {
  const range = document.createRange();
  return [...node.data.matchAll(/\S+/g)].flatMap(({ 0: text, index }) => {
    range.setStart(node, index);
    range.setEnd(node, index + text.length);
    const { left, top, width, height } = range.getBoundingClientRect();
    return { box: { left, top, width, height }, text, parent: node.parentElement! };
  });
}

/** Words that stood side by side stay together when there are too many to throw one by one. */
function gather(words: Word[], room: number): Word[] {
  const most = Math.ceil(words.length / Math.max(1, room));
  if (most === 1) return words;
  const groups: Word[][] = [];
  for (const word of words) {
    const group = groups.at(-1);
    const before = group?.at(-1);
    if (
      group &&
      before &&
      group.length < most + 1 &&
      before.parent === word.parent &&
      Math.abs(before.box.top - word.box.top) < 3
    ) {
      group.push(word);
    } else groups.push([word]);
  }
  return groups.map((group) => {
    const { left, top, height } = group[0].box;
    const last = group.at(-1)!.box;
    return {
      parent: group[0].parent,
      text: group.map(({ text }) => text).join(' '),
      box: { left, top, height, width: last.left + last.width - left },
    };
  });
}

function piecesOf(part: HTMLElement, room: number): [Box, HTMLElement][] {
  const found: [Box, HTMLElement][] = [];
  const words: Word[] = [];
  const walk = (node: Node) => {
    if (node instanceof Text) {
      if (node.data.trim()) words.push(...wordsOf(node));
      return;
    }
    if (
      !(node instanceof Element) ||
      node.matches('.sr-only, .part__hit, .lifeline, [data-life], [hidden]')
    ) {
      return;
    }
    if (!inView(node.getBoundingClientRect()) && getComputedStyle(node).display !== 'contents') {
      return;
    }
    if (getComputedStyle(node).visibility === 'hidden') return;
    if (node instanceof HTMLImageElement) found.push(...tilesOf(node));
    else if (node.matches(WHOLE)) found.push(wholeOf(node));
    else node.childNodes.forEach(walk);
  };
  walk(part);
  const seen = words.filter(({ box }) => inView(box));
  for (const { box, text, parent } of gather(seen, room - found.length)) {
    const el = pieceAt(box, parent);
    el.textContent = text;
    el.style.background = paperOf(parent);
    found.push([box, el]);
  }
  return found.filter(([box]) => inView(box)).slice(0, room);
}

const transformTo = ({ x, y, turn }: Step, { left, top, width, height }: Box) =>
  `translate(${(x - left - width / 2).toFixed(1)}px, ${(y - top - height / 2).toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`;

/** Where the part's own words start, below the email button if it holds that. */
const cornerOf = (part: HTMLElement) =>
  (part.querySelector(':scope > .part__in') ?? part).getBoundingClientRect();

/** The part itself is about to go. What can be seen of it falls. */
export function drop(id: string, part: HTMLElement, hit: Point) {
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'rubble';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    heap = newHeap(document.documentElement.clientWidth, barTop() + 6);
  }
  const used = fallen.reduce((sum, { pieces }) => sum + pieces.length, 0);
  heap!.floor = barTop() + 6;
  const corner = cornerOf(part);
  const made = piecesOf(part, Math.min(EACH, Math.max(10, ALL - used)));
  layer.append(...made.map(([, el]) => el));
  const pieces = made.map(([box, el]): Piece => {
    const way = fall(box, hit, heap!);
    const end = way.at(-1)!;
    animate(
      el,
      [
        // Until its turn comes it hangs on where it was.
        { transform: transformTo(way[0], box), offset: 0 },
        ...way.map((step) => ({ transform: transformTo(step, box), offset: step.at / end.at })),
      ],
      { duration: end.at * 1000, fill: 'backwards' }
    );
    // And from there on it simply lies where it fell.
    el.style.transform = transformTo(end, box);
    return {
      el,
      box,
      tall: bottomOf(layer),
      inPart: { x: box.left - corner.left, y: box.top - corner.top },
    };
  });
  fallen.push({ id, pieces });
}

/** Everything flies back to its place, and the real thing is there when it lands. */
export function putBack(find: (id: string) => HTMLElement | null) {
  const pile = layer;
  const bottom = bottomOf(pile);
  const running: Animation[] = [];
  const go = (...args: Parameters<typeof animate>) => {
    const one = animate(...args);
    if (one) running.push(one);
  };
  let longest = 0;
  fallen.forEach(({ id, pieces }, nth) => {
    const part = find(id);
    if (!part || pieces.length === 0) return;
    const corner = cornerOf(part);
    const wait = nth * 90;
    pieces.forEach(({ el, box, inPart, tall }) => {
      const home = {
        left: corner.left + inPart.x,
        top: corner.top + inPart.y,
        width: box.width,
        height: box.height,
      };
      const delay = wait + Math.random() * 160;
      const there = {
        x: home.left + box.width / 2,
        y: home.top + box.height / 2 + tall - bottom,
        turn: 0,
        at: 0,
      };
      // It may still be falling.
      const now = getComputedStyle(el).transform;
      el.getAnimations?.().forEach((one) => one.cancel());
      go(
        el,
        inView(home)
          ? [
              { transform: now, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' },
              { transform: transformTo(there, box), opacity: 1, offset: 0.9 },
              { transform: transformTo(there, box), opacity: 0 },
            ]
          : [{ transform: now }, { transform: now, opacity: 0 }],
        { duration: BACK, delay, fill: 'both' }
      );
      longest = Math.max(longest, delay + BACK);
    });
    go(part, [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], {
      duration: BACK + 60,
      delay: wait,
      fill: 'backwards',
    });
  });
  layer = null;
  heap = null;
  fallen = [];
  returning = pile && { pile, running };
  window.setTimeout(() => {
    pile?.remove();
    if (returning?.pile === pile) returning = null;
  }, longest + 60);
}

/** Gone at once, for when nothing should move. */
export function sweep() {
  returning?.running.forEach((one) => one.cancel());
  returning?.pile.remove();
  returning = null;
  layer?.remove();
  layer = null;
  heap = null;
  fallen = [];
}
