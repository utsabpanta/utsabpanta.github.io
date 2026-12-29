import { useCallback, useEffect, useRef, useState } from 'react';
import { runs } from '../data/demos';
import { useActive } from '../lib/hooks';
import { isStill, useMotion } from '../lib/motion';

const START = 1;
const SECONDS = 3.8;

type Run = (typeof runs)[number];

/** The step whose turn it is: the latest that is still running, or else the latest to start. */
function stepAt({ steps }: Run, time: number) {
  const started = steps.filter(({ from }) => from <= time);
  return started.filter(({ to }) => to >= time).at(-1) ?? started.at(-1) ?? steps[0];
}

/** Some steps are over in a blink, so the tape stops on them long enough to be read. */
const stopsIn = ({ steps }: Run) =>
  steps
    .filter(({ from, to }, i) => to - from < 60 && !(steps[i + 1]?.from <= to))
    .map(({ to, failed }) => ({ at: to, seconds: failed ? 2.2 : 1.8 }));

/** How long the tape has been playing by the time it gets somewhere. */
const secondsAt = (run: Run, time: number) =>
  stopsIn(run)
    .filter(({ at }) => at < time)
    .reduce((sum, stop) => sum + stop.seconds, (time / run.length) * SECONDS);

/** Where the tape is after some seconds of playing. */
function timeAfter(run: Run, seconds: number) {
  const speed = run.length / SECONDS;
  let left = seconds;
  let time = 0;
  for (const stop of stopsIn(run)) {
    const travel = (stop.at - time) / speed;
    if (left < travel) break;
    time = stop.at;
    left = Math.max(0, left - travel - stop.seconds);
  }
  return Math.min(run.length, time + left * speed);
}

/** tracebird's own sample runs on a tape. Drag it back to any moment to see what the agent knew. */
export default function RewindDemo({ shown }: { shown: boolean }) {
  const [chosen, setChosen] = useState(START);
  const { length, steps, said, title, end } = runs[chosen];
  const [time, setTime] = useState<number>(() => (isStill() ? length : 0));
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);
  const tape = useRef<HTMLDivElement>(null);
  const active = useActive(tape, 0.2);
  /** How long it has been playing for, the stops on the way included. */
  const seconds = useRef(0);
  const moving = useMotion();

  const stop = useCallback(() => setPlaying(false), []);
  const play = useCallback((index: number, start = 0) => {
    seconds.current = secondsAt(runs[index], start);
    setTime(isStill() ? runs[index].length : start);
    setPlaying(!isStill());
  }, []);

  // It plays while it can be seen, and waits where it is when it can't.
  useEffect(() => {
    if (!playing || !active) return;
    const run = runs[chosen];
    let before = 0;
    frame.current = requestAnimationFrame(function tick(now) {
      seconds.current += before && (now - before) / 1000;
      before = now;
      const at = timeAfter(run, seconds.current);
      setTime(at);
      if (at === run.length) return setPlaying(false);
      frame.current = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame.current);
  }, [active, chosen, playing]);

  // The switch in the header can be pressed halfway through.
  useEffect(() => {
    if (playing && !moving) play(chosen);
  }, [chosen, moving, play, playing]);

  useEffect(() => play(START), [play]);

  // Another project was opened.
  useEffect(() => {
    if (!shown) stop();
  }, [shown, stop]);

  const choose = (index: number) => {
    setChosen(index);
    play(index);
  };

  const finished = time >= length;
  const now = stepAt(runs[chosen], time);

  const goTo = (at: number) => {
    stop();
    setTime(at);
  };

  return (
    <div className="demo">
      <h3>{title}</h3>
      <fieldset className="picker">
        <legend className="sr-only">Choose a run</legend>
        {runs.map(({ label }, i) => (
          <label key={label}>
            <input type="radio" name="run" checked={i === chosen} onChange={() => choose(i)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <div
        ref={tape}
        className={`demo__picture tape ${steps.length < 4 ? 'tape--roomy' : ''}`}
        style={{ '--at': Math.min(1, time / length) } as React.CSSProperties}
      >
        <div className="tape__rows">
          <ol>
            {steps.map((step) => {
              const state =
                step.from > time ? 'is-ahead' : step === now && !finished ? 'is-now' : '';
              return (
                <li
                  key={step.name}
                  className={`${state} ${step.failed ? 'is-failed' : ''} ${step.failed && finished ? 'is-hint' : ''}`}
                >
                  <button type="button" onClick={() => goTo(step.to)}>
                    <span className="sr-only">Go to </span>
                    <strong>{step.name}</strong>
                    <span>
                      {step.to - step.from} ms{step.failed && ', failed'}
                    </span>
                  </button>
                  <span className="tape__track">
                    <i
                      style={{
                        left: `${(step.from / length) * 100}%`,
                        width: `${((step.to - step.from) / length) * 100}%`,
                      }}
                    >
                      <b
                        style={{
                          transform: `scaleX(${Math.min(1, Math.max(0, (time - step.from) / (step.to - step.from)))})`,
                        }}
                      />
                    </i>
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="tape__track tape__head" aria-hidden>
            <i />
          </div>
        </div>
        <label className="tape__scrub">
          <span>
            {Math.round(time)} of {length} ms
          </span>
          <input
            type="range"
            min={0}
            max={length}
            step={length / 100}
            value={time}
            aria-label="Rewind the run"
            aria-valuetext={`${Math.round(time)} milliseconds, ${finished ? 'finished' : now.name}`}
            onChange={(event) => goTo(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="demo__caption" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        {finished ? (
          <div key="end">
            <p className="demo__lead">{end.lead}</p>
            <p>{end.text}</p>
          </div>
        ) : (
          <div key={now.lead ?? now.name}>
            <p className="demo__lead">{now.lead ?? now.name}</p>
            <p>{now.text}</p>
          </div>
        )}
      </div>
      {moving && (
        <div className="demo__buttons">
          <button
            type="button"
            className="button button--next"
            onClick={() => (playing ? stop() : play(chosen, finished ? 0 : time))}
          >
            {playing ? 'Pause' : finished ? 'Play it again' : 'Play'}
          </button>
        </div>
      )}
      <dl className="tape__said">
        {said
          .filter(({ at }) => at <= time)
          .map(({ who, text, failed }) => (
            <div key={who} className={failed ? 'is-failed' : undefined}>
              <dt>{who}</dt>
              <dd>{text}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
