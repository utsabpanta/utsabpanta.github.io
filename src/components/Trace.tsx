import { flushSync } from 'react-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { edges, nodes, scenarios, type NodeId } from '../data/trace';
import { GITHUB } from '../data/site';
import { isStill } from '../lib/motion';
import {
  boxOf,
  edgeOf,
  layouts,
  pathOf,
  pointAt,
  pointsOf,
  timing,
  trailAfter,
  type LayoutName,
  type Trail,
} from '../lib/trace';

const SOURCE = `${GITHUB}/aws-system-design/blob/main/docs/03-interview-designs/payment-system.md`;
const FIRST = scenarios.findIndex((scenario) => scenario.id === 'twice');
const nodeIds = Object.keys(nodes) as NodeId[];

/** cubic-bezier(.3, 0, .2, 1), close enough for a square crossing a line. */
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const order = (n: number) => ({ '--i': n }) as React.CSSProperties;

/** On a phone a name takes two lines when it doesn't fit on one. */
const linesOf = (name: string, layout: LayoutName) => {
  if (layout === 'mid' || name.length < 13) return [name];
  const words = name.split(' ');
  return [words[0], words.slice(1).join(' ')];
};

function Diagram({ layout, trail, moving }: { layout: LayoutName; trail: Trail; moving: boolean }) {
  const { width, height } = layouts[layout];
  const size = 12;

  return (
    <svg className={`map map--${layout}`} viewBox={`-2 -2 ${width + 4} ${height + 4}`} aria-hidden>
      {edges.map((edge, i) => (
        <path
          key={i}
          d={pathOf(pointsOf(edge, layout))}
          pathLength={edge.nightly ? undefined : 1}
          style={order(i)}
          className={`edge ${edge.nightly ? 'edge--nightly' : 'edge--line'} ${trail.edges[i] ? `is-${trail.edges[i]}` : ''}`}
        />
      ))}
      {[0, 1].map((n) => (
        <g key={n} data-mover={n} visibility="hidden">
          <path className="edge edge--moving" pathLength={1} />
          <rect className="request" width={size} height={size} />
        </g>
      ))}
      {nodeIds.map((id, i) => {
        const { name, sub, kind } = nodes[id];
        const { x, y, w, h } = boxOf(id, layout);
        const mark = trail.nodes[id];
        const current = !moving && trail.current.includes(id);
        const lines = linesOf(name, layout);
        const state = `${mark ? `is-${mark}` : ''} ${current ? 'is-current' : ''}`;
        return (
          <g
            key={id}
            className={`node node--${kind} ${state}`}
            transform={`translate(${x} ${y})`}
            style={order(i)}
          >
            <rect className="node__box" width={w} height={h} />
            {kind === 'store' && (
              <rect className="node__bar" x={1} y={h - 7} width={w - 2} height={6} />
            )}
            {layout === 'mid' ? (
              <>
                <text className="node__name" x={9} y={21}>
                  {name}
                </text>
                <text className="node__sub" x={9} y={38}>
                  {sub}
                </text>
              </>
            ) : (
              lines.map((line, n) => (
                <text
                  key={line}
                  className="node__name"
                  x={8}
                  y={(lines.length === 1 ? 29 : 21) + n * 16 - (kind === 'store' ? 2 : 0)}
                >
                  {line}
                </text>
              ))
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function Trace({ shown }: { shown: boolean }) {
  const [scene, setScene] = useState(FIRST);
  const [step, setStep] = useState(0);
  /** Legs walked in the step being played, or null when nothing is moving. */
  const [walked, setWalked] = useState<number | null>(null);
  const [travelling, setTravelling] = useState(false);
  const map = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const frame = useRef(0);
  const touched = useRef(false);

  const scenario = scenarios[scene];
  const count = scenario.steps.length;
  const finished = step === count;
  const at = Math.min(step, count - 1);
  const trail = useMemo(() => trailAfter(scenario, at, walked ?? Infinity), [scenario, at, walked]);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    map.current?.querySelectorAll('[data-mover]').forEach((el) => {
      el.setAttribute('visibility', 'hidden');
    });
    setWalked(null);
    setTravelling(false);
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const play = useCallback(
    (sceneIndex: number, stepIndex: number) => {
      stop();
      const item = scenarios[sceneIndex].steps[stepIndex];
      if (!item || item.legs.length === 0 || isStill()) return;

      const moves = timing(item);
      const lines = moves.map(({ legs }) =>
        legs.map((leg) => {
          const { index, backwards } = edgeOf(leg);
          const at = (layout: LayoutName) => {
            const points = pointsOf(edges[index], layout);
            return backwards ? points.reverse() : points;
          };
          return { mid: at('mid'), tall: at('tall') };
        })
      );
      const start = performance.now();
      let active = -1;
      let arrived = -1;
      setWalked(0);
      setTravelling(true);

      const tick = (now: number) => {
        // The switch in the header can be pressed halfway through.
        if (isStill()) return stop();
        const elapsed = Math.max(0, now - start);
        const n = moves.filter((move) => elapsed >= move.start).length - 1;
        const { start: from, time } = moves[n];
        const share = Math.min(1, (elapsed - from) / time);

        if (n !== active) {
          active = n;
          setWalked(n);
          setTravelling(true);
        }
        (['mid', 'tall'] as const).forEach((layout) => {
          map.current?.querySelectorAll(`.map--${layout} [data-mover]`).forEach((mover, i) => {
            const points = lines[n][i]?.[layout];
            mover.setAttribute('visibility', points && share < 1 ? 'visible' : 'hidden');
            if (!points) return;
            const [path, square] = mover.children;
            const half = Number(square.getAttribute('width')) / 2;
            const [x, y] = pointAt(points, ease(share));
            path.setAttribute('d', pathOf(points));
            path.setAttribute('stroke-dashoffset', String(1 - ease(share)));
            mover.classList.toggle('is-fault', !!item.fault);
            square.setAttribute('x', String(x - half));
            square.setAttribute('y', String(y - half));
          });
        });
        if (share === 1 && arrived !== n) {
          arrived = n;
          const last = n === moves.length - 1;
          // Commit now, so the finished line is there in the same frame the moving one goes.
          flushSync(() => {
            setWalked(last ? null : n + 1);
            setTravelling(false);
          });
          if (last) return;
        }
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [stop]
  );

  // The first time the diagram comes into view, it shows once that it can move.
  useEffect(() => {
    const el = map.current;
    if (!el || isStill()) return;
    let wait = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // The parts of the diagram arrive first.
        wait = window.setTimeout(() => {
          if (!touched.current) play(FIRST, 0);
        }, 650);
      },
      { threshold: 0.45 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(wait);
    };
  }, [play]);

  // Another project was opened, so this one finishes its step where it is.
  useEffect(() => {
    if (shown) return;
    touched.current = true;
    stop();
  }, [shown, stop]);

  const choose = (index: number) => {
    touched.current = true;
    setScene(index);
    setStep(0);
    play(index, 0);
  };
  const next = () => {
    if (finished) return choose((scene + 1) % scenarios.length);
    touched.current = true;
    setStep(step + 1);
    play(scene, step + 1);
  };
  const back = () => {
    stop();
    setStep(Math.max(0, step - 1));
    // The Back button is about to disappear, so keyboard focus moves on.
    if (step === 1) nextButton.current?.focus();
  };

  const following = scenarios[scene + 1];
  const nextLabel = !finished
    ? step === count - 1
      ? 'See the result'
      : 'Next step'
    : following
      ? `Next: ${following.label}`
      : 'Start again';

  return (
    <div className="demo">
      <h3>{scenario.title}</h3>
      <fieldset className="picker">
        <legend className="sr-only">Choose what happens</legend>
        {scenarios.map(({ id, label }, i) => (
          <label key={id}>
            <input
              type="radio"
              name="trace"
              value={id}
              checked={i === scene}
              onChange={() => choose(i)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <div className="demo__picture" ref={map} data-reveal="most">
        <Diagram layout="mid" trail={trail} moving={travelling} />
        <Diagram layout="tall" trail={trail} moving={travelling} />
      </div>

      <div className="demo__caption" aria-live="polite" aria-atomic="true">
        <div className="steps" aria-hidden>
          {scenario.steps.map(({ text }, i) => (
            <i
              key={text}
              className={finished || i < step ? 'is-done' : i === step ? 'is-now' : undefined}
            />
          ))}
        </div>
        {finished ? (
          <div key="result">
            <p className="demo__lead">{scenario.result}</p>
            {scenario.why && <p>{scenario.why}</p>}
          </div>
        ) : (
          <div key={`${scene}-${step}`}>
            <p className="meta">
              Step {step + 1} of {count}
            </p>
            <p className="demo__story">{scenario.steps[step].text}</p>
          </div>
        )}
      </div>
      <div className="demo__buttons">
        <button type="button" className="button button--next" ref={nextButton} onClick={next}>
          {nextLabel}
        </button>
        <button
          type="button"
          className="trace__back"
          onClick={back}
          style={{ visibility: step === 0 ? 'hidden' : undefined }}
        >
          Back
        </button>
      </div>

      <details className="trace__words">
        <summary>Read this as text</summary>
        <ol>
          {scenario.steps.map(({ text }) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
        <p>
          {scenario.result} {scenario.why}
        </p>
        <p>
          The full version is the <a href={SOURCE}>payment system design</a> in the repo.
        </p>
      </details>
    </div>
  );
}
