import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import {
  codeOf,
  codes,
  decisions,
  designOf,
  FIRST,
  lessonOf,
  offer,
  outcomeOf,
  safe,
  say,
  type Outcome,
} from '../data/pay';
import { GITHUB, SITE_URL } from '../data/site';
import { keptHere, useBeforePaint, useKept } from '../lib/kept';
import { isStill } from '../lib/motion';
import {
  check,
  isStuck,
  isTwice,
  movesFrom,
  START,
  type Answer,
  type Design,
  type Move,
} from '../lib/payments';
import { usePlayer } from '../lib/player';
import CopyButton from './CopyButton';
import PayPicture from './PayPicture';

const PATTERN = `${GITHUB}/aws-system-design/blob/main/docs/02-patterns/idempotency.md`;
const MODEL = `${GITHUB}/utsabpanta.github.io/blob/main/src/lib/payments.ts`;

type Goal = 'twice' | 'stuck' | 'saved';
const goalOf = ({ twice, stuck }: Answer): Goal => (twice ? 'twice' : stuck ? 'stuck' : 'saved');

const outcomes: Record<Outcome, string> = {
  safe: 'safe',
  twice: 'can charge twice',
  waits: 'can leave them waiting',
};

const count = (n: number) => n.toLocaleString('en-US');

/** What became of the customer, once there is nothing left to happen. */
function endOf(design: Design, moves: Move[], answer: Answer) {
  const state = moves.at(-1)?.next ?? START;
  if (isTwice(state)) {
    const least = answer.twice!.length;
    return {
      lead: 'They paid $250 for a $125 order.',
      text:
        moves.length > least
          ? `It took you ${moves.length} moves. The shortest way takes ${least}.`
          : `You did it in ${least} moves, and there is no shorter way.`,
    };
  }
  if (movesFrom(design, state).length) return null;
  if (isStuck(design, state))
    return {
      lead: 'They never hear back.',
      text: state.charges
        ? 'The card was charged, and nobody will tell them.'
        : 'Nothing was charged, and nobody will tell them that either.',
    };
  return {
    lead: 'They paid once, and they know it.',
    text:
      answer.twice || answer.stuck
        ? 'This design can go wrong, but not that way. Undo a move and try another.'
        : `With this design, all ${count(answer.ways)} ways end like this.`,
  };
}

/** The source of the checker itself, fetched when someone wants to read it. */
function Model() {
  const [source, setSource] = useState('');
  const load = () => {
    if (source) return;
    import('../lib/payments.ts?raw').then(
      (file) => setSource(file.default),
      () => undefined
    );
  };
  return (
    <details className="pay__model" onToggle={load}>
      <summary>Read the model behind it</summary>
      <p>
        It’s about 200 lines and runs in your browser. It allows two presses and one crash, and says
        at the top what else it takes for granted. <a href={MODEL}>Open it on GitHub</a>
      </p>
      {source && (
        <pre tabIndex={0} role="group" aria-label="The model, in TypeScript">
          <code>{source}</code>
        </pre>
      )}
    </details>
  );
}

/** A payment that may be sent twice: change the design, and every way it can go is checked. */
export default function PayModel() {
  const [code, setCode] = useKept('pay', FIRST, (kept) => codes.includes(kept));
  const design = useMemo(() => designOf(code), [code]);
  const { answer, time } = useMemo(() => {
    const start = performance.now();
    return { answer: check(design), time: performance.now() - start };
  }, [design]);
  /** How long it took is only known, and only true, in the reader's own browser. */
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);

  const [goal, setGoal] = useState<Goal>(() => goalOf(answer));
  /** The moves that the reader has made, once they have taken over. */
  const [own, setOwn] = useState<Move[] | null>(null);
  const found = useMemo(() => answer[goal] ?? answer[goalOf(answer)] ?? [], [answer, goal]);
  const moves = own ?? found;
  const { picture, active, playing, shown, move, state, play, goTo } = usePlayer(moves);

  // An address such as /#pay-1011 opens that design. Coming back, the last one chosen wins.
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useBeforePaint(() => {
    const cameBack = !arrived.current && keptHere('pay') !== undefined;
    arrived.current = true;
    const asked = hash.match(/^#pay-([01]{4})$/)?.[1];
    if (!asked || cameBack) return;
    setCode(asked);
    setOwn(null);
  }, [hash, key, setCode]);

  // It waits at the start, and runs by itself once: the first time the reader gets here. After
  // that, every change to the design plays what comes of it.
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || isStill()) play(0, found.length);
    else goTo(0);
  }, [found, goTo, play]);
  useEffect(() => {
    if (!active || ran.current) return;
    ran.current = true;
    play(0, found.length);
  }, [active, found.length, play]);

  const choose = (next: string) => {
    ran.current = true;
    setCode(next);
    setGoal(goalOf(check(designOf(next))));
    setOwn(null);
  };
  const watch = (to: Goal) => {
    ran.current = true;
    setGoal(to);
    setOwn(null);
    play(0, answer[to]!.length);
  };
  const takeOver = () => {
    ran.current = true;
    setOwn([]);
    goTo(0);
  };

  const offers = useRef<HTMLDivElement>(null);
  const pick = (next: Move) => {
    const list = [...(own ?? []), next];
    setOwn(list);
    play(list.length - 1, list.length);
  };
  const undo = () => {
    const list = own!.slice(0, -1);
    setOwn(list);
    goTo(list.length);
  };
  // The button that was pressed may be gone, and the keyboard shouldn't lose its place.
  useEffect(() => {
    if (own?.length && document.activeElement === document.body) offers.current?.focus();
  }, [own]);

  const end = own && endOf(design, own, answer);
  const stuck = !playing && isStuck(design, state);
  const nothing = !answer.twice && !answer.stuck;
  const verdicts = [
    { goal: 'twice', name: 'Charged twice', moves: answer.twice },
    { goal: 'stuck', name: 'Left with no answer', moves: answer.stuck },
  ] as const;

  return (
    <section className="pay" id="pay" aria-labelledby="pay-title">
      {/* Where a link to a design lands. */}
      {codes.map((item) => (
        <span key={item} id={`pay-${item}`} />
      ))}
      <div className="wrap">
        <header className="pay__head">
          <h2 id="pay-title">Try to charge this customer twice.</h2>
          <p>
            They press Pay, hear nothing and press again. One of your servers may die along the way.
            Change the design, and this page checks every way it could go.
          </p>
        </header>

        <div className="pay__desk">
          <div className="pay__design">
            <div className="switches" role="group" aria-label="The design">
              {decisions.map(({ key: name, name: label, what }) => (
                <button
                  key={name}
                  type="button"
                  role="switch"
                  aria-checked={design[name]}
                  onClick={() => choose(codeOf({ ...design, [name]: !design[name] }))}
                >
                  <i aria-hidden />
                  <span>
                    <strong>{label}</strong>
                    <span className="sr-only">. </span>
                    {what}
                  </span>
                </button>
              ))}
            </div>
            <dl className="verdict">
              {verdicts.map((verdict) => (
                <div key={verdict.goal} className={verdict.moves ? 'is-possible' : undefined}>
                  <dt>{verdict.name}</dt>
                  <dd>
                    {verdict.moves ? (
                      <>
                        Possible{' '}
                        <button type="button" onClick={() => watch(verdict.goal)}>
                          Watch<span className="sr-only"> how: {verdict.name}</span>
                        </button>
                      </>
                    ) : (
                      'Never'
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="pay__lesson">{lessonOf(design)}</p>
            <p className="meta">
              {count(answer.ways)} ways it could go, all of them checked
              {here && ` in ${time < 1 ? 'under 1' : Math.round(time)} ms`}.
            </p>
            <p className="sr-only" role="status">
              {verdicts
                .map(({ name, moves: way }) => `${name}: ${way ? 'possible' : 'never'}.`)
                .join(' ')}{' '}
              {lessonOf(design)}
            </p>
          </div>

          <div className="pay__show">
            <div className="pay__bar">
              <p className={isTwice(state) ? 'pay__amount is-fault' : 'pay__amount'}>
                <span>Charged to the card</span>
                <strong>${state.charges * 125}</strong>
              </p>
              <div className="pay__buttons">
                {!own && (
                  <button
                    type="button"
                    className="button button--next"
                    onClick={() =>
                      playing ? goTo(shown) : play(shown === moves.length ? 0 : shown, moves.length)
                    }
                  >
                    {playing ? 'Pause' : shown === moves.length ? 'Play it again' : 'Play'}
                  </button>
                )}
                <button
                  type="button"
                  className="button button--plain"
                  onClick={() => (own ? watch(goalOf(answer)) : takeOver())}
                >
                  {own ? 'Stop driving' : 'Drive it yourself'}
                </button>
              </div>
            </div>

            <div className="pay__picture" ref={picture}>
              <PayPicture design={design} state={state} move={move} stuck={stuck} />
            </div>

            <div className="pay__run">
              <h3>
                {own
                  ? 'You’re the bad luck. What happens next?'
                  : nothing
                    ? 'The closest call: a server dies right after it charges'
                    : `The shortest way there, in ${found.length} moves`}
              </h3>
              {own && (
                <div
                  className="offers"
                  ref={offers}
                  tabIndex={-1}
                  role="group"
                  aria-label="What happens next"
                >
                  <div role="status">
                    {end ? (
                      <p>
                        <strong>{end.lead}</strong> {end.text}
                      </p>
                    ) : (
                      <p className="sr-only">{own.length > 0 && say(own.at(-1)!)}</p>
                    )}
                  </div>
                  {!end &&
                    movesFrom(design, own.at(-1)?.next ?? START).map((next, i) => (
                      <button key={i} type="button" onClick={() => pick(next)}>
                        {offer(next)}
                      </button>
                    ))}
                  {own.length > 0 && (
                    <button type="button" className="is-back" onClick={undo}>
                      Undo
                    </button>
                  )}
                </div>
              )}
              <ol style={{ '--rows': Math.ceil(moves.length / 2) } as CSSProperties}>
                {moves.map((item, i) => {
                  const now = move === item && shown > 0;
                  const look = [
                    i > shown || (i === shown && !playing) ? 'is-ahead' : '',
                    now || (playing && i === shown) ? 'is-now' : '',
                    item.kind === 'crash' || isTwice(item.next) ? 'is-fault' : '',
                  ];
                  return (
                    <li key={i} className={look.join(' ')}>
                      <button
                        type="button"
                        aria-current={now ? 'step' : undefined}
                        onClick={() => goTo(i + 1)}
                      >
                        {say(item)}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <fieldset className="designs">
            <legend>
              There are {codes.length} designs here, and only{' '}
              <strong>{safe.length} are safe</strong>.
            </legend>
            <div>
              {codes.map((item) => (
                <label key={item} className={`is-${outcomeOf(item)}`}>
                  <input
                    type="radio"
                    name="design"
                    value={item}
                    checked={item === code}
                    onChange={() => choose(item)}
                  />
                  <i aria-hidden />
                  <span className="sr-only">
                    {decisions
                      .filter((_, i) => item[i] === '1')
                      .map(({ name }) => name)
                      .join(', ') || 'Nothing switched on'}
                    : {outcomes[outcomeOf(item)]}
                  </span>
                </label>
              ))}
            </div>
            <ul aria-hidden>
              <li className="is-safe">Safe</li>
              <li className="is-waits">Can leave them waiting</li>
              <li className="is-twice">Can charge twice</li>
            </ul>
          </fieldset>
        </div>

        <div className="pay__more">
          <div className="pay__links">
            <CopyButton className="text-button" text={() => `${SITE_URL}/#pay-${code}`}>
              Copy a link to this design
            </CopyButton>
            <a href={PATTERN}>Read about the pattern</a>
            <span>It isn’t a system from work.</span>
          </div>
          <Model />
        </div>
      </div>
    </section>
  );
}
