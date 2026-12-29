import { useEffect, useRef } from 'react';
import { useMotion } from '../lib/motion';

const GAP = 28;
const TAIL = 7;
const REACH = 120;
const steps = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

let greeted = false;

interface Runner {
  /** The crossings it has passed, newest first, as [column, row]. */
  path: [number, number][];
  way: number;
  share: number;
  speed: number;
  /** Crossings left, for the ones a click sends out. */
  life: number;
  /** How visible it is. It fades in, and fades out where it stops. */
  glow: number;
}

/**
 * Requests finding their way across a grid behind the introduction. They route around the words,
 * the grid lights up near the pointer, and a click sends out a few more.
 */
export default function Traffic() {
  const ref = useRef<HTMLCanvasElement>(null);
  const moving = useMotion();

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext?.('2d');
    const host = canvas?.parentElement;
    if (!canvas || !context || !host) return;

    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let blocked: boolean[] = [];
    let runners: Runner[] = [];
    let pointer: [number, number] | null = null;
    let frame = 0;
    let last = 0;
    let visible = true;
    let count = 0;

    const isFree = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < columns && y < rows && !blocked[y * columns + x];

    const turn = (runner: Runner) => {
      const [x, y] = runner.path[0];
      const open = [0, 1, 3]
        .map((by) => (runner.way + by) % 4)
        .filter((way) => isFree(x + steps[way][0], y + steps[way][1]));
      if (open.length === 0) return false;
      runner.way =
        open[0] === runner.way && Math.random() < 0.78
          ? runner.way
          : open[Math.floor(Math.random() * open.length)];
      return true;
    };

    const spawn = (at?: [number, number], way = Math.floor(Math.random() * 4)): Runner | null => {
      for (let tries = 0; tries < 40; tries++) {
        const cell: [number, number] = at ?? [
          Math.floor(Math.random() * columns),
          Math.floor(Math.random() * rows),
        ];
        const runner: Runner = {
          path: [cell],
          way,
          share: 0,
          speed: 3.4 + Math.random() * 2.4,
          life: at ? 12 : Infinity,
          glow: 0,
        };
        if (isFree(...cell) && turn(runner)) return runner;
        if (at) return null;
      }
      return null;
    };

    /** Marks the crossings that lie under the words. */
    const block = () => {
      const box = host.getBoundingClientRect();
      blocked = new Array(columns * rows).fill(false);
      host.querySelectorAll('[data-solid], [data-solid-parts] > *').forEach((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const solid = el.hasAttribute('data-solid')
          ? el.getBoundingClientRect()
          : range.getBoundingClientRect();
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < columns; x++) {
            const left = box.left + (x + 0.5) * GAP;
            const top = box.top + (y + 0.5) * GAP;
            if (
              left > solid.left - 16 &&
              left < solid.right + 16 &&
              top > solid.top - 10 &&
              top < solid.bottom + 10
            ) {
              blocked[y * columns + x] = true;
            }
          }
        }
      });
      runners = runners.filter(
        ({ path: [[x, y]], way }) => isFree(x, y) && isFree(x + steps[way][0], y + steps[way][1])
      );
    };

    const measure = () => {
      const box = host.getBoundingClientRect();
      const scale = Math.min(2, window.devicePixelRatio || 1);
      width = box.width;
      height = box.height;
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      columns = Math.ceil(width / GAP);
      rows = Math.ceil(height / GAP);
      runners = [];
      block();
      count = Math.max(4, Math.min(9, Math.round((columns * rows) / 80)));
      runners = Array.from({ length: count }, () => spawn()).filter((runner) => runner !== null);
    };

    const place = ([x, y]: [number, number]): [number, number] => [
      (x + 0.5) * GAP,
      (y + 0.5) * GAP,
    ];

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          if (blocked[y * columns + x]) continue;
          const [left, top] = place([x, y]);
          const near = pointer
            ? Math.max(0, 1 - Math.hypot(left - pointer[0], top - pointer[1]) / REACH)
            : 0;
          const size = 2 + near * 3;
          context.fillStyle = `rgba(165, 205, 251, ${0.13 + near * 0.6})`;
          context.fillRect(left - size / 2, top - size / 2, size, size);
        }
      }
      for (const { path, way, share, glow } of runners) {
        const [x, y] = path[0];
        const head = place([x + steps[way][0] * share, y + steps[way][1] * share]);
        const fade = glow;
        const points = [head, ...path.map(place)];
        context.lineWidth = 2;
        for (let i = 1; i < points.length; i++) {
          context.strokeStyle = `rgba(165, 205, 251, ${0.5 * fade * (1 - i / points.length)})`;
          context.beginPath();
          context.moveTo(...points[i - 1]);
          context.lineTo(...points[i]);
          context.stroke();
        }
        context.fillStyle = `rgba(255, 255, 255, ${0.65 * fade})`;
        context.fillRect(head[0] - 3, head[1] - 3, 6, 6);
      }
    };

    const advance = (seconds: number) => {
      for (const runner of runners) {
        const leaving = runner.life <= 0;
        runner.glow = Math.min(1, Math.max(0, runner.glow + (leaving ? -2.5 : 3) * seconds));
        if (leaving) continue;
        runner.share += seconds * runner.speed;
        if (runner.share < 1) continue;
        const [x, y] = runner.path[0];
        runner.path.unshift([x + steps[runner.way][0], y + steps[runner.way][1]]);
        runner.path.length = Math.min(runner.path.length, TAIL);
        runner.share -= 1;
        runner.life -= 1;
        if (!turn(runner)) runner.life = 0;
      }
      runners = runners.flatMap((runner) => {
        if (runner.life > 0 || runner.glow > 0) return runner;
        // One that got stuck starts somewhere else. One from a click is done.
        return runners.length <= count ? (spawn() ?? []) : [];
      });
      if (runners.length < count) runners.push(...[spawn()].filter((runner) => runner !== null));
    };

    const tick = (now: number) => {
      // The first frame can carry a time from just before the start.
      advance(Math.min(0.05, Math.max(0, (now - last) / 1000)));
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (!moving || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      pointer = [event.clientX - box.left, event.clientY - box.top];
      if (!moving) draw();
    };
    const onLeave = () => {
      pointer = null;
      if (!moving) draw();
    };
    /** Sends one out each way from a point on the screen. */
    const burst = (left: number, top: number) => {
      const box = canvas.getBoundingClientRect();
      const cell: [number, number] = [
        Math.floor((left - box.left) / GAP),
        Math.floor((top - box.top) / GAP),
      ];
      steps.forEach((_, way) => {
        const runner = spawn([...cell], way);
        if (runner) runners.push(runner);
      });
    };
    const onClick = (event: MouseEvent) => {
      if (!moving || (event.target as Element).closest('a, button') || runners.length > 40) return;
      burst(event.clientX, event.clientY);
    };

    const settle = () => {
      measure();
      // A still page gets the traffic as it would look a moment in.
      if (!moving) for (let i = 0; i < 90; i++) advance(0.04);
      draw();
    };
    settle();
    const sizes = new ResizeObserver(settle);
    sizes.observe(host);
    // The words settle after their entrance, and again once their own font has loaded.
    const settled = window.setTimeout(() => {
      block();
      // Once, the stop where I am now sends some out itself. It shows what a click does.
      const now = host.querySelector('.career li');
      if (!moving || greeted || !now) return;
      greeted = true;
      const { left, top } = now.getBoundingClientRect();
      const box = host.getBoundingClientRect();
      if (left > GAP * 2) burst(left - GAP * 1.2, top + 12);
      else burst(box.left + box.width / 2, box.bottom - GAP * 1.5);
    }, 1900);
    document.fonts?.ready.then(() => canvas.isConnected && block());
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    views.observe(canvas);
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settled);
      sizes.disconnect();
      views.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('click', onClick);
    };
  }, [moving]);

  return <canvas className="traffic" ref={ref} aria-hidden />;
}
