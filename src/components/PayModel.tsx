import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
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
import {
  check,
  isStuck,
  isTwice,
  movesFrom,
  START,
  type Answer,
  type Design,
  type Limits,
  type Move,
} from '../lib/payments';
import { usePlayer } from '../lib/player';
import { decode, encode, finish, replay } from '../lib/runs';
import CopyButton from './CopyButton';
import PayPicture from './PayPicture';
import WayMap from './WayMap';

const PATTERN = `${GITHUB}/aws-system-design/blob/main/docs/02-patterns/idempotency.md`;
const MODEL = `${GITHUB}/utsabpanta.github.io/blob/main/src/lib/payments.ts`;
/** The design, whether both servers may die, and perhaps a run. */
const ADDRESS = /^#pay-([01]{4})(x2)?(?:-(\d{1,16}))?$/;
/** Once someone has seen a run at full length, the next ones are quicker. */
const FASTER = 1.7;

type Goal = 'twice' | 'stuck' | 'saved';
const goalOf = ({ twice, stuck }: Answer): Goal => (twice ? 'twice' : stuck ? 'stuck' : 'saved');

interface Setup {
  code: string;
  crashes: number;
  /** The visitor has had their go, and the design is theirs to change. */
  open: boolean;
}
const BEFORE: Setup = { code: FIRST, crashes: 1, open: false };
const isSetup = (kept: Setup) =>
  codes.includes(kept?.code) && [1, 2].includes(kept.crashes) && typeof kept.open === 'boolean';
const limitsOf = ({ crashes }: Setup): Limits => ({ presses: 2, crashes });

interface Run {
  moves: Move[];
  title: string;
  /** The reader decides what happens next. */
  driving: boolean;
}
const NOTHING: Run = { moves: [], title: 'What happened', driving: true };

/** The run that says the most about a design. */
function tellingRun(answer: Answer, goal = goalOf(answer)): Run {
  const moves = answer[goal]!;
  return {
    moves,
    title:
      goal === 'saved'
        ? 'The closest call: a server dies right after it charges'
        : `The shortest way there, in ${moves.length} moves`,
    driving: false,
  };
}

const outcomes: Record<Outcome, string> = {
  safe: 'safe',
  twice: 'can charge twice',
  waits: 'can leave them waiting',
};

const count = (n: number) => n.toLocaleString('en-US');

/** What became of the customer, once there is nothing left to happen. */
function endOf(design: Design, { moves, driving }: Run, answer: Answer, limits: Limits) {
  const state = moves.at(-1)?.next ?? START;
  if (isTwice(state)) {
    const least = answer.twice!.length;
    return {
      lead: 'They paid $250 for a $125 order.',
      text: !driving
        ? `It takes ${least} moves, and there is no shorter way.`
        : moves.length > least
          ? `It took you ${moves.length} moves. The shortest way takes ${least}.`
          : `You did it in ${least} moves, and there is no shorter way.`,
    };
  }
  if (movesFrom(design, state, limits).length) return null;
  if (isStuck(design, state, limits)) {
    const told = moves.some(({ kind }) => kind === 'refuse');
    return {
      lead: 'They never get a real answer.',
      text: `${state.charges ? 'The card was charged' : 'Nothing was charged'}, and ${
        told ? 'all they were told is to wait' : 'nobody tells them'
      }.`,
    };
  }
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
        It runs in your browser, and is tested on every deploy. The top of it says what it takes for
        granted and what it leaves out, like declined cards. <a href={MODEL}>Open it on GitHub</a>
      </p>
      {source && (
        <pre tabIndex={0} role="group" aria-label="The model, in TypeScript">
          <code>{source}</code>
        </pre>
      )}
    </details>
  );
}

/**
 * A payment that may be sent twice. First the visitor tries to break it. Then the design is theirs
 * to change, and every way it can go is checked.
 */
export default function PayModel() {
  const [setup, setSetup] = useKept('pay', BEFORE, isSetup);
  const { code, crashes, open } = setup;
  const design = useMemo(() => designOf(code), [code]);
  const limits = useMemo(() => limitsOf({ code, crashes, open }), [code, crashes, open]);
  const { answer, time } = useMemo(() => {
    const start = performance.now();
    return { answer: check(design, limits), time: performance.now() - start };
  }, [design, limits]);
  /** How long it took is only known, and only true, in the reader's own browser. */
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);

  const [run, setRun] = useState(NOTHING);
  /** The attack that the visitor made, or was shown. Every new design has to stand up to it. */
  const [attack, setAttack] = useState<Move[] | null>(null);
  const { moves, driving } = run;
  const player = usePlayer(moves);
  const { picture, moving, playing, held, shown, done, move, state, play, goTo } = player;
  const speed = useRef(1);

  const start = useCallback(
    (next: Run) => {
      setRun(next);
      play(0, next.moves.length, speed.current);
      speed.current = FASTER;
    },
    [play]
  );

  /** The last setup that a press has dealt with. Any other one came from the browser's history. */
  const settled = useRef(BEFORE);
  const settle = useCallback(
    (next: Setup) => {
      settled.current = next;
      setSetup(next);
      // An address that names a design goes on naming the one on screen.
      if (!ADDRESS.test(window.location.hash)) return;
      const hash = `#pay-${next.code}${next.crashes > 1 ? 'x2' : ''}`;
      window.history.replaceState(window.history.state, '', hash);
    },
    [setSetup]
  );
  useEffect(() => {
    if (setup === settled.current) return;
    settled.current = setup;
    const next = setup.open ? tellingRun(answer) : NOTHING;
    setRun(next);
    goTo(next.moves.length);
  }, [answer, goTo, setup]);

  // An address such as /#pay-1011 opens that design. Coming back, the last one chosen wins.
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useBeforePaint(() => {
    const cameBack = !arrived.current && keptHere('pay') !== undefined;
    arrived.current = true;
    const [, asked, both, digits] = hash.match(ADDRESS) ?? [];
    if (!asked || cameBack) return;
    const next = { code: asked, crashes: both ? 2 : 1, open: true };
    settled.current = next;
    setSetup(next);
    const sent = digits && decode(designOf(asked), digits, limitsOf(next));
    start(
      sent
        ? { moves: sent, title: 'The run that someone sent you', driving: false }
        : tellingRun(check(designOf(asked), limitsOf(next)))
    );
  }, [hash, key, setSetup, start]);

  /** Another design, and the same bad luck. */
  const change = (next: Setup) => {
    const to = designOf(next.code);
    settle(next);
    if (driving) {
      const same = replay(to, moves, limitsOf(next));
      setRun({ ...run, moves: same });
      goTo(same.length);
    } else if (attack) {
      start({
        moves: finish(to, replay(to, attack, limitsOf(next)), limitsOf(next)),
        title: 'The same attack on this design',
        driving: false,
      });
    } else start(tellingRun(check(to, limitsOf(next))));
  };
  const watch = (goal: Goal) => {
    start(tellingRun(answer, goal));
    // On a phone the picture is further down.
    picture.current?.scrollIntoView({ block: 'nearest', behavior: moving ? 'smooth' : 'auto' });
  };
  const takeOver = () => {
    setRun(NOTHING);
    goTo(0);
  };
  const firstDecision = useRef<HTMLButtonElement>(null);
  const toTheDesign = () => {
    if (moves.length) setAttack(moves);
    settle({ ...setup, open: true });
    setRun({ ...run, title: driving ? 'Your attack' : run.title, driving: false });
  };
  // The button that opened it is gone, so the keyboard goes on to what it opened.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current && document.activeElement === document.body) {
      firstDecision.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  const choices = useRef<HTMLDivElement>(null);
  const pick = (next: Move) => {
    const list = [...moves, next];
    setRun({ ...run, moves: list });
    play(list.length - 1, list.length, 1.3);
  };
  /** Back to an earlier point, to go on from there. */
  const backTo = (to: number) => {
    setRun({ ...run, moves: moves.slice(0, to) });
    goTo(to);
  };
  // Every move brings new choices, and the button that was pressed may be gone.
  const pressed = useRef(false);
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    if (document.activeElement === document.body) {
      choices.current?.querySelector('button')?.focus({ preventScroll: true });
    }
  }, [run]);

  const end = done && moves.length > 0 && (driving || !open) && endOf(design, run, answer, limits);
  const won = end && isTwice(state);
  const stuck = done && isStuck(design, state, limits);
  const verdicts = [
    { goal: 'twice', name: 'Charged twice', ways: answer.waysTwice },
    { goal: 'stuck', name: 'Left with no answer', ways: answer.waysStuck },
  ] as const;
  const third = useMemo(
    () => (crashes > 1 ? count(check(design, { presses: 3, crashes }).ways) : undefined),
    [crashes, design]
  );
  const lesson = lessonOf(design, third);
  const outcomesNow = useMemo(
    () =>
      codes.map((item): Outcome => {
        if (crashes === 1) return outcomeOf(item);
        const { twice, stuck: waits } = check(designOf(item), limits);
        return twice ? 'twice' : waits ? 'waits' : 'safe';
      }),
    [crashes, limits]
  );
  const link = () =>
    `${SITE_URL}/#pay-${code}${crashes > 1 ? 'x2' : ''}${
      moves.length ? `-${encode(design, moves, limits)}` : ''
    }`;

  const amount = (
    <p className={isTwice(state) ? 'pay__amount is-fault' : 'pay__amount'}>
      <span>Charged to the card</span>
      <strong>${state.charges * 125}</strong>
    </p>
  );
  const copy = (
    <CopyButton className="text-button" text={link} otherwise="Your browser didn’t allow it.">
      {driving && won ? 'Copy a link to this double charge' : 'Copy a link to this run'}
    </CopyButton>
  );
  const offers = (driving || !open) && (
    <div
      className="offers"
      ref={choices}
      role="group"
      aria-label="What happens next"
      onClickCapture={(event) => {
        // A double click is meant for the first button only, not for the one that takes its place.
        if (event.detail > 1) event.stopPropagation();
        else pressed.current = true;
      }}
    >
      <div role="status">
        {end ? (
          <p>
            <strong>{end.lead}</strong> {end.text}
          </p>
        ) : (
          <p className="sr-only">{driving && moves.length > 0 && say(moves.at(-1)!)}</p>
        )}
      </div>
      {won && !open && (
        <button type="button" className="button button--next" onClick={toTheDesign}>
          Now fix the design
        </button>
      )}
      {driving &&
        !won &&
        movesFrom(design, moves.at(-1)?.next ?? START, limits).map((next) => (
          <button
            key={next.kind === 'crash' || next.kind === 'press' ? next.kind + next.who : next.who}
            type="button"
            className={moves.length === 0 ? 'button button--next' : undefined}
            onClick={() => pick(next)}
          >
            {offer(next)}
          </button>
        ))}
      {driving && moves.length > 0 && (
        <button type="button" className="is-back" onClick={() => backTo(moves.length - 1)}>
          Undo
        </button>
      )}
      {!driving && done && (
        <button type="button" className="is-back" onClick={takeOver}>
          Try it yourself
        </button>
      )}
      {won && copy}
    </div>
  );

  return (
    <section className="pay" id="pay" aria-labelledby="pay-title">
      <div className="wrap">
        <header className="pay__head">
          <h2 id="pay-title">Try to charge this customer twice.</h2>
          <p>
            {open
              ? 'Now you’re the engineer. Change the design, and this page checks every way it could go.'
              : 'You’re the bad luck. The customer gets no answer and presses again. Servers are slow, and one of them may die.'}
          </p>
        </header>

        <div className="pay__desk">
          {open ? (
            <div className="pay__design">
              <h3 className="pay__key" id="pay-key">
                A key is a ticket number for one payment. Four decisions about it:
              </h3>
              <div className="switches" role="group" aria-labelledby="pay-key">
                {decisions.map(({ key: name, name: label, what }, i) => (
                  <button
                    key={name}
                    type="button"
                    role="switch"
                    aria-checked={design[name]}
                    ref={i === 0 ? firstDecision : undefined}
                    onClick={() =>
                      change({ ...setup, code: codeOf({ ...design, [name]: !design[name] }) })
                    }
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
                {verdicts.map(({ goal, name, ways }) => (
                  <div key={goal} className={ways ? 'is-possible' : undefined}>
                    <dt>{name}</dt>
                    <dd>
                      {ways ? (
                        <>
                          {count(ways)} ways
                          <button type="button" onClick={() => watch(goal)}>
                            Watch<span className="sr-only"> one: {name}</span>
                          </button>
                        </>
                      ) : (
                        'Never'
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="pay__lesson">{lesson}</p>
              <p className="sr-only" role="status">
                {verdicts
                  .map(({ name, ways }) => `${name}: ${ways ? `${count(ways)} ways` : 'never'}.`)
                  .join(' ')}{' '}
                {lesson}
              </p>
            </div>
          ) : (
            <div className="pay__attack">
              {amount}
              {!end && <h3>{moves.length ? 'What happens next?' : 'It starts with one press.'}</h3>}
              {offers}
              {driving && !won && (
                <p className="pay__show-me">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setAttack(answer.twice);
                      start(tellingRun(answer));
                    }}
                  >
                    Show me how
                  </button>
                </p>
              )}
            </div>
          )}

          <div className="pay__show">
            {open && (
              <div className="pay__bar">
                {amount}
                <div className="pay__buttons">
                  {!driving && (
                    <button
                      type="button"
                      className="button button--next"
                      onClick={() => {
                        if (playing) player.hold(!held);
                        else if (moving) play(shown === moves.length ? 0 : shown, moves.length);
                        else goTo(shown === moves.length ? 0 : shown + 1);
                      }}
                    >
                      {playing && !held
                        ? 'Pause'
                        : shown === moves.length
                          ? moving
                            ? 'Play it again'
                            : 'Back to the start'
                          : moving
                            ? 'Play'
                            : 'Next move'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="button button--plain"
                    onClick={() => (driving ? watch(goalOf(answer)) : takeOver())}
                  >
                    {driving ? 'Stop driving' : 'Drive it yourself'}
                  </button>
                </div>
              </div>
            )}

            <div className="pay__picture" ref={picture}>
              <PayPicture design={design} state={state} move={move} stuck={stuck} />
            </div>

            <div className="pay__run">
              {open && driving && <h3>You’re the bad luck again. What happens next?</h3>}
              {open && offers}
              {moves.length > 0 && <h3>{run.title}</h3>}
              <ol style={{ '--rows': Math.ceil(moves.length / 2) } as CSSProperties}>
                {moves.map((item, i) => {
                  const now = move === item && shown > 0;
                  const look = [
                    i > shown || (i === shown && !playing) ? 'is-ahead' : '',
                    now || (playing && i === shown) ? 'is-now' : '',
                    item.kind === 'crash' || (isTwice(item.next) && isTwice(state))
                      ? 'is-fault'
                      : '',
                  ];
                  return (
                    <li key={i} className={look.join(' ')}>
                      <button
                        type="button"
                        aria-current={now ? 'step' : undefined}
                        onClick={() => (driving ? backTo(i + 1) : goTo(i + 1))}
                      >
                        {say(item)}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>

        {open && (
          <div className="pay__ways">
            <div>
              <h3>
                {answer.waysTwice || answer.waysStuck
                  ? `${count(answer.waysTwice || answer.waysStuck)} of the ${count(answer.ways)} ways ${
                      answer.waysTwice ? 'charge them twice.' : 'leave them waiting.'
                    }`
                  : `All ${count(answer.ways)} ways end with one charge and an answer.`}
              </h3>
              <p>
                Each square is a situation, and each line is something happening. Your run is lit.
                {here && ` Checked just now, in ${time < 1 ? 'under 1' : Math.round(time)} ms.`}
              </p>
              <div className="switches">
                <button
                  type="button"
                  role="switch"
                  aria-checked={crashes > 1}
                  onClick={() => change({ ...setup, crashes: crashes > 1 ? 1 : 2 })}
                >
                  <i aria-hidden />
                  <span>
                    <strong>Let both servers die</strong>
                    <span className="sr-only">. </span>
                    Two crashes, and still only two presses
                  </span>
                </button>
              </div>
            </div>
            <div className="pay__map">
              <WayMap design={design} limits={limits} moves={moves} shown={shown} />
              <ul className="key" aria-hidden>
                <li className="is-fine">One charge and an answer</li>
                <li className="is-twice">Charged twice</li>
                <li className="is-stuck">No answer</li>
              </ul>
            </div>
            <fieldset className="designs">
              <legend>
                {crashes === 1 ? (
                  <>
                    Of all {codes.length} designs, <strong>{safe.length} are safe</strong>.
                  </>
                ) : (
                  <>
                    Of all {codes.length} designs, <strong>none is safe</strong> from two crashes.
                  </>
                )}
              </legend>
              <div>
                {codes.map((item, n) => (
                  <label key={item} className={`is-${outcomesNow[n]}`}>
                    <input
                      type="radio"
                      name="design"
                      value={item}
                      checked={item === code}
                      onChange={() => change({ ...setup, code: item })}
                    />
                    <i aria-hidden />
                    <span className="sr-only">
                      {decisions
                        .filter((_, i) => item[i] === '1')
                        .map(({ name }) => name)
                        .join(', ') || 'Nothing switched on'}
                      : {outcomes[outcomesNow[n]]}
                    </span>
                  </label>
                ))}
              </div>
              <ul className="key" aria-hidden>
                <li className="is-safe">Safe</li>
                <li className="is-waits">Can leave them waiting</li>
                <li className="is-twice">Can charge twice</li>
              </ul>
            </fieldset>
          </div>
        )}

        <div className="pay__more">
          <div className="pay__links">
            {open && copy}
            <a href={PATTERN}>Read about the pattern</a>
            <span>It isn’t a system from work.</span>
          </div>
          <Model />
        </div>
      </div>
    </section>
  );
}
