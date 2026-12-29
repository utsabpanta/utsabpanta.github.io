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
  say,
  type Outcome,
} from '../data/pay';
import { GITHUB, SITE_URL } from '../data/site';
import { addressOf, limitsOf, readAddress, type Test } from '../lib/address';
import { keptHere, useBeforePaint, useKept } from '../lib/kept';
import {
  check,
  isLost,
  isStuck,
  isTwice,
  movesFrom,
  START,
  type Answer,
  type Design,
  type Limits,
  type Move,
  type State,
} from '../lib/payments';
import { usePlayer } from '../lib/player';
import { finish, isBadLuck, lastChance, replay } from '../lib/runs';
import CopyButton from './CopyButton';
import PayPicture from './PayPicture';
import WayMap from './WayMap';

const PATTERN = `${GITHUB}/aws-system-design/blob/main/docs/02-patterns/idempotency.md`;
const MODEL = `${GITHUB}/utsabpanta.github.io/blob/main/src/lib/payments.ts`;
/** Once someone has seen a run at full length, the next ones are quicker. */
const FASTER = 1.7;

/** Where they start from when it is their turn. */
const NOTHING_ON = '0000';

type Goal = 'twice' | 'stuck' | 'lost' | 'saved';
const goalOf = ({ twice, stuck }: Answer): Goal => (twice ? 'twice' : stuck ? 'stuck' : 'saved');

interface Setup extends Test {
  /** The visitor has had their go, and the design is theirs to change. */
  open: boolean;
  /** They have found a design that is safe, so the rest of it can be shown. */
  found: boolean;
  /** The attack so far, or the one that every design has to stand up to, as an address. */
  attack: string;
}
const BEFORE: Setup = {
  code: FIRST,
  crashes: 1,
  forgets: 0,
  open: false,
  found: false,
  attack: '',
};
const isSetup = (kept: Setup) =>
  codes.includes(kept?.code) &&
  [1, 2].includes(kept.crashes) &&
  [0, 1].includes(kept.forgets) &&
  typeof kept.open === 'boolean' &&
  typeof kept.found === 'boolean' &&
  typeof kept.attack === 'string';

interface Run {
  moves: Move[];
  title: string;
  /** The reader decides what happens next. */
  driving: boolean;
}
const own = (moves: Move[]): Run => ({ moves, title: 'What happened', driving: true });

const movesIn = ({ length }: Move[]) => (length === 1 ? 'one move' : `${length} moves`);

/** The run that says the most about a design. */
function tellingRun(answer: Answer, goal = goalOf(answer)): Run {
  const moves = answer[goal]!;
  return {
    moves,
    title:
      goal === 'saved'
        ? 'The closest call: a server dies right after it charges'
        : `The shortest way to it, in ${movesIn(moves)}`,
    driving: false,
  };
}

const endIn = (moves: Move[]): State => moves.at(-1)?.next ?? START;

/** What a design has to answer to: the visitor's attack, or a better one if that doesn't work. */
function answerTo(test: Test, attack: Move[]): Run {
  const design = designOf(test.code);
  const limits = limitsOf(test);
  const answer = check(design, limits);
  if (!attack.length) return tellingRun(answer);
  const moves = finish(design, replay(design, attack, limits), limits);
  const again = (title: string) => ({ moves, title, driving: false });
  const worst = goalOf(answer);
  if (worst === 'saved') return again('The same attack on this design');
  if (isTwice(endIn(moves))) return again('The same attack still works');
  if (worst === 'stuck' && isStuck(design, endIn(moves), limits)) {
    return again('The same attack leaves them waiting here');
  }
  const better = tellingRun(answer);
  return {
    ...better,
    title: `That attack fails here. This one doesn’t, in ${movesIn(better.moves)}`,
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
  const state = endIn(moves);
  if (isTwice(state)) {
    const least = answer.twice!.length;
    const odds = `Of the ${count(answer.ways)} ways this could go, ${count(answer.waysTwice)} end like this.`;
    return {
      lead: 'They paid $250 for a $125 order.',
      text: !driving
        ? ''
        : moves.length > least
          ? `It took you ${moves.length} moves. The shortest way takes ${least}. ${odds}`
          : `You did it in ${least} moves, and there is no shorter way. ${odds}`,
      isGood: false,
    };
  }
  if (movesFrom(design, state, limits).length) return null;
  if (!state.answered) {
    const told = state.servers.includes('refused');
    return {
      lead: 'They never get a real answer.',
      text: `${state.charges ? 'The card was charged' : 'Nothing was charged'}, and ${
        told ? 'all they were told is to wait' : 'nobody tells them'
      }.`,
      isGood: false,
    };
  }
  return {
    lead: 'They paid once, and they know it.',
    text: isLost(design, state, limits)
      ? 'But the database still says “started”, and nobody is left to put it right.'
      : '',
    isGood: true,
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
        It runs in your browser, and is tested before every deploy. The top of it says what it takes
        for granted and what it leaves out, like declined cards.{' '}
        <a href={MODEL}>Open it on GitHub</a>
      </p>
      {source && (
        <pre tabIndex={0} role="group" aria-label="The model, in TypeScript">
          <code>{source}</code>
        </pre>
      )}
    </details>
  );
}

function Switch({
  on,
  name,
  what,
  onClick,
}: {
  on: boolean;
  name: string;
  what: string;
  onClick: () => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick}>
      <i aria-hidden />
      <span>
        <strong>{name}</strong>
        <span className="sr-only">. </span>
        {what}
      </span>
    </button>
  );
}

/**
 * A payment that may be sent twice. First the visitor tries to break it. Then the design is theirs
 * to change, and every way it can go is checked.
 */
export default function PayModel() {
  const [setup, setSetup] = useKept('pay', BEFORE, isSetup);
  const { code, crashes, forgets, open } = setup;
  const design = useMemo(() => designOf(code), [code]);
  const limits = useMemo(() => limitsOf({ code, crashes, forgets }), [code, crashes, forgets]);
  const { answer, time } = useMemo(() => {
    const start = performance.now();
    return { answer: check(design, limits), time: performance.now() - start };
  }, [design, limits]);
  /** How long it took is only known, and only true, in the reader's own browser. */
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);

  const [run, setRun] = useState(() => own([]));
  const { moves, driving } = run;
  const { picture, moving, playing, held, hold, shown, done, move, state, play, goTo } =
    usePlayer(moves);
  const seenOne = useRef(false);

  /** Plays a run, from the first move that the reader hasn't just seen. */
  const start = useCallback(
    (next: Run, before: Move[] = [], coming = false) => {
      const changed = next.moves.findIndex(
        ({ kind, who }, i) => before[i]?.kind !== kind || before[i].who !== who
      );
      setRun(next);
      play(Math.max(0, changed), next.moves.length, seenOne.current ? FASTER : 1, coming);
      seenOne.current = true;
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
      if (!readAddress(window.location.hash)) return;
      window.history.replaceState(window.history.state, '', addressOf(next));
    },
    [setSetup]
  );
  useBeforePaint(() => {
    if (setup === settled.current) return;
    settled.current = setup;
    const before = readAddress(setup.attack)?.moves ?? [];
    const next = setup.open ? answerTo(setup, before) : own(before);
    setRun(next);
    goTo(next.moves.length);
  }, [goTo, setup]);

  // An address such as /payments#pay-1011 opens that design. Coming back, the last one chosen wins.
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useBeforePaint(() => {
    const cameBack = !arrived.current && keptHere('pay') !== undefined;
    arrived.current = true;
    const asked = readAddress(hash);
    if (!asked || cameBack) return;
    const attack = asked.moves.length ? addressOf(asked.test, asked.moves) : '';
    const found = check(designOf(asked.test.code), limitsOf(asked.test));
    const next = {
      ...asked.test,
      open: true,
      found: goalOf(found) === 'saved' || asked.test.crashes > 1 || asked.test.forgets > 0,
      attack,
    };
    settled.current = next;
    setSetup(next);
    const telling = tellingRun(found);
    start(
      attack
        ? {
            moves: asked.moves,
            title: `Someone sent you this run of ${movesIn(asked.moves)}`,
            driving: false,
          }
        : asked.broken
          ? { ...telling, title: 'That link was damaged, so this is another run' }
          : telling,
      [],
      true
    );
  }, [hash, key, setSetup, start]);

  /** The design or the test has changed, and it has to answer for it. */
  const change = (part: Partial<Test>) => {
    const next = { ...setup, ...part };
    next.found ||= goalOf(check(designOf(next.code), limitsOf(next))) === 'saved';
    settle(next);
    if (driving) {
      const same = replay(designOf(next.code), moves, limitsOf(next));
      setRun({ ...run, moves: same });
      goTo(same.length);
    } else start(answerTo(next, readAddress(next.attack)?.moves ?? []), moves);
  };
  /** On a phone the picture can be off screen when it's asked for. */
  const bringPicture = () =>
    picture.current?.scrollIntoView({ block: 'nearest', behavior: moving ? 'smooth' : 'auto' });
  const watch = (goal: Goal) => {
    start(tellingRun(answer, goal), [], true);
    bringPicture();
  };

  const title = useRef<HTMLHeadingElement>(null);
  const toTheDesign = () => {
    const next = { ...setup, code: NOTHING_ON, open: true, attack: addressOf(setup, moves) };
    settle(next);
    start(answerTo(next, moves), moves);
  };
  /** Back to the design that everyone starts with, also for someone who came by a link. */
  const startOver = () => {
    if (readAddress(window.location.hash)) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
    settled.current = BEFORE;
    setSetup(BEFORE);
    setRun(own([]));
    goTo(0);
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: 'center' });
  };
  // Most of what was here is gone, so the keyboard goes back to where it starts.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current && document.activeElement === document.body) {
      title.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  /** The reader's own moves. Before the design opens, they are kept as the attack. */
  const drive = (next: Move[]) => {
    setRun({ ...run, ...own(next) });
    if (!open) settle({ ...setup, attack: next.length ? addressOf(setup, next) : '' });
  };
  const choices = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const pick = (next: Move) => {
    const list = [...moves, next];
    drive(list);
    play(list.length - 1, list.length, 1.3);
  };
  /** Back to an earlier point, to go on from there. */
  const backTo = (to: number) => {
    drive(moves.slice(0, to));
    goTo(to);
  };

  const last = endIn(moves);
  const over = isTwice(last);
  const end = done && moves.length > 0 && endOf(design, run, answer, limits);
  const won = !!end && over;
  const chance = useMemo(
    () => (driving && !over ? lastChance(design, moves, limits) : moves.length),
    [design, driving, limits, moves, over]
  );
  // Every move brings new choices, and the button that was pressed may be gone.
  useEffect(() => {
    const next = choices.current?.querySelector('button');
    if (!pressed.current || !next) return;
    pressed.current = false;
    if (document.activeElement === document.body) next.focus({ preventScroll: true });
  }, [run, won, open]);

  const stuck = done && isStuck(design, state, limits);
  const verdicts = [
    { goal: 'twice', name: 'Charged twice', ways: answer.waysTwice },
    { goal: 'stuck', name: 'Left with no answer', ways: answer.waysStuck },
    { goal: 'lost', name: 'Paid, but not recorded', ways: answer.waysLost },
  ] as const;
  const wrong = answer.waysTwice || answer.waysStuck;
  const lesson = useMemo(() => {
    const third = check(design, { presses: 3, crashes: 2, forgets: 0 }).ways;
    return lessonOf(design, limits, count(third));
  }, [design, limits]);
  const outcomesNow = useMemo(
    () =>
      codes.map((item): Outcome => {
        if (crashes === 1 && !forgets) return outcomeOf(item);
        const { twice, stuck: waits } = check(designOf(item), limits);
        return twice ? 'twice' : waits ? 'waits' : 'safe';
      }),
    [crashes, forgets, limits]
  );
  const safeNow = outcomesNow.filter((outcome) => outcome === 'safe').length;

  const amount = (
    <p className={isTwice(state) ? 'pay__amount is-fault' : 'pay__amount'}>
      <span>Charged to the card</span>
      <strong>${state.charges * 125}</strong>
    </p>
  );
  const copy = (
    <CopyButton
      className="text-button"
      text={() => `${SITE_URL}/payments${addressOf(setup, moves)}`}
      otherwise="Your browser didn’t allow it."
    >
      {won ? 'Copy a link to this double charge' : 'Copy a link to this run'}
    </CopyButton>
  );

  const options = driving && !over ? movesFrom(design, last, limits) : [];
  const groups = [
    { name: 'Let it work', options: options.filter((option) => !isBadLuck(option)) },
    { name: 'Bad luck', options: options.filter(isBadLuck) },
  ].filter((group) => group.options.length > 0);

  const ending = (
    <div role="status">
      {end ? (
        <p className="pay__end">
          <strong>{end.lead}</strong> {end.text}
          {driving &&
            end.isGood &&
            chance > 0 &&
            chance < moves.length &&
            ' This order was safe, but another isn’t.'}
        </p>
      ) : (
        <p className="sr-only">{driving && moves.length > 0 && say(moves.at(-1)!)}</p>
      )}
    </div>
  );
  const offers = (
    <div
      className="offers"
      ref={choices}
      role="group"
      aria-label="What happens next"
      onClickCapture={(event) => {
        pressed.current = true;
        // A double click is meant for the first button, not for the one that takes its place.
        const undo = event.target instanceof Element && event.target.closest('.is-back');
        if (event.detail > 1 && !undo) event.stopPropagation();
      }}
    >
      {moves.length === 0 && options.length > 0 ? (
        <button type="button" className="button button--next" onClick={() => pick(options[0])}>
          {offer(options[0])}
        </button>
      ) : (
        groups.map(({ name, options: list }) => (
          <div key={name} role="group" aria-label={name}>
            <p aria-hidden>{name}</p>
            {list.map((next) => (
              <button key={next.kind + next.who} type="button" onClick={() => pick(next)}>
                {offer(next)}
              </button>
            ))}
          </div>
        ))
      )}
      {won && !open && (
        <button type="button" className="button button--next" onClick={toTheDesign}>
          Now make it impossible
        </button>
      )}
      {!open && !driving && !playing && !end && (
        <button
          type="button"
          className="button button--next"
          onClick={() => play(shown, moves.length)}
        >
          Go on
        </button>
      )}
      {driving && !over && chance > 0 && chance < moves.length && (
        <button type="button" onClick={() => backTo(chance)}>
          Back to where it can still go wrong
        </button>
      )}
      {driving && moves.length > 0 && (!over || won) && (
        <button type="button" className="is-back" onClick={() => backTo(moves.length - 1)}>
          Undo
        </button>
      )}
      {!open && !driving && !playing && (
        <button
          type="button"
          className="is-back"
          onClick={() => {
            drive([]);
            goTo(0);
          }}
        >
          Try it yourself
        </button>
      )}
      {won && !open && copy}
    </div>
  );

  return (
    <section className="pay" id="pay" aria-labelledby="pay-title">
      <div className="wrap">
        <header className="pay__head">
          <h2 id="pay-title" ref={title} tabIndex={-1}>
            {open ? 'Now make it impossible.' : 'Try to charge this customer twice.'}
          </h2>
          <p>
            {open
              ? `${
                  code === NOTHING_ON && readAddress(setup.attack)?.test.code === FIRST
                    ? 'The design you broke had three of these four protections. Now they’re all off. '
                    : ''
                }Switch on as few of the four as you can. Each time, this page checks every way it could go.`
              : 'You decide what goes wrong. The customer gets no answer and presses again. Servers are slow, and one of them may die.'}
          </p>
        </header>
        <noscript>
          <p>
            Trying it needs JavaScript. In short, it takes six moves:{' '}
            {check(designOf(FIRST)).twice!.map(say).join(' ')}
          </p>
        </noscript>

        {open && (
          <div className="pay__desk pay__desk--design">
            <h3 className="pay__says">
              {wrong
                ? `${count(wrong)} of the ${count(answer.ways)} ways ${
                    !answer.waysTwice
                      ? 'leave them waiting'
                      : answer.waysStuck
                        ? `charge them twice, and ${count(answer.waysStuck)} leave them waiting`
                        : 'charge them twice'
                  }.`
                : `All ${count(answer.ways)} ways end with one charge and an answer.`}
            </h3>
            <div className="pay__ways">
              <WayMap design={design} limits={limits} moves={moves} shown={shown} />
              <ul className="key" aria-hidden>
                <li className="is-fine">One charge and an answer</li>
                <li className="is-twice">Charged twice</li>
                <li className="is-waits">No answer</li>
              </ul>
              <p className="meta">
                Each line is one thing happening, and each path from left to right is one way it can
                go. The white one is on screen below. These are ways, not odds, and they take it
                that the customer presses again whenever no answer comes.
                {here && ` Checked just now, in ${time < 1 ? 'under 1' : Math.round(time)} ms.`}
              </p>
            </div>
            <div className="pay__design">
              <h3 id="pay-key">
                A key is a ticket number for one payment. Four decisions about it:
              </h3>
              <div className="switches" role="group" aria-labelledby="pay-key">
                {decisions.map(({ key: name, name: label, what }) => (
                  <Switch
                    key={name}
                    on={design[name]}
                    name={label}
                    what={what}
                    onClick={() => change({ code: codeOf({ ...design, [name]: !design[name] }) })}
                  />
                ))}
              </div>
              {setup.found && (
                <>
                  <h3 id="pay-harder">Now make it harder:</h3>
                  <div className="switches" role="group" aria-labelledby="pay-harder">
                    <Switch
                      on={crashes > 1}
                      name="Both servers may die"
                      what="And still only two presses"
                      onClick={() => change({ crashes: crashes > 1 ? 1 : 2 })}
                    />
                    <Switch
                      on={forgets > 0}
                      name="The processor may forget"
                      what="Real ones drop keys after a while"
                      onClick={() => change({ forgets: forgets ? 0 : 1 })}
                    />
                  </div>
                </>
              )}
              <p className="sr-only" role="status">
                {verdicts
                  .map(({ name, ways }) => `${name}: ${ways ? `${count(ways)} ways` : 'never'}.`)
                  .join(' ')}{' '}
                {lesson}
              </p>
            </div>
          </div>
        )}

        <div
          className={
            open ? 'pay__desk pay__desk--play pay__desk--open' : 'pay__desk pay__desk--play'
          }
        >
          <div className="pay__attack">
            {amount}
            {open ? (
              <>
                <div className="pay__buttons">
                  {!driving && (
                    <button
                      type="button"
                      className="button button--next"
                      onClick={() => {
                        const from = shown === moves.length ? 0 : shown;
                        if (playing) hold(!held);
                        else if (moving) {
                          play(from, moves.length, FASTER, true);
                          bringPicture();
                        } else goTo(shown === moves.length ? 0 : shown + 1);
                      }}
                    >
                      {playing && !held
                        ? 'Pause'
                        : shown < moves.length
                          ? moving
                            ? 'Play'
                            : 'Next move'
                          : moving
                            ? 'Play it again'
                            : 'Back to the start'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="button button--plain"
                    onClick={() => {
                      if (driving) return start(answerTo(setup, moves));
                      // From where it stands, or from the start when it's over.
                      const to = shown < moves.length ? shown : 0;
                      drive(moves.slice(0, to));
                      goTo(to);
                    }}
                  >
                    {driving ? 'Back to the replay' : 'Try it yourself'}
                  </button>
                </div>
                {ending}
                {driving ? offers : <p className="pay__lesson">{lesson}</p>}
              </>
            ) : (
              <>
                {!end && (driving || playing) && (
                  <h3>
                    {playing && !driving
                      ? 'Watch.'
                      : moves.length
                        ? 'What happens next?'
                        : 'It starts with one press.'}
                  </h3>
                )}
                {ending}
                {offers}
                <p className="pay__hint">
                  {moves.length > 0 && !end && (
                    <>
                      The key is a ticket number for this payment, so that a second press can be
                      recognized.{' '}
                    </>
                  )}
                  {driving && !won && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => start(tellingRun(answer))}
                    >
                      Show me how
                    </button>
                  )}
                </p>
              </>
            )}
          </div>

          <div className="pay__show">
            <div className="pay__picture" ref={picture}>
              <PayPicture design={design} state={state} move={move} stuck={stuck} />
            </div>
            {moves.length > 0 && (
              <div className="pay__run">
                <h3>{run.title}</h3>
                <ol style={{ '--rows': Math.ceil(moves.length / 2) } as CSSProperties}>
                  {moves.map((item, i) => {
                    const now = move === item && shown > 0;
                    const look = [
                      i > shown || (i === shown && !playing) ? 'is-ahead' : '',
                      now || (playing && i === shown) ? 'is-now' : '',
                      item.kind === 'crash' ||
                      item.kind === 'forget' ||
                      (isTwice(item.next) && isTwice(state))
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
                          {driving && <span className="sr-only">Go back to: </span>}
                          {say(item)}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>

          {open && (
            <div className="pay__verdict">
              <dl className="verdict">
                {verdicts.map(({ goal, name, ways }) => (
                  <div key={goal} className={ways && goal !== 'lost' ? 'is-possible' : undefined}>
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
              {setup.found ? (
                <fieldset className="designs">
                  <legend>
                    Of all {codes.length} designs,{' '}
                    <strong>{safeNow ? `${safeNow} are safe` : 'none is safe'}</strong>
                    {!safeNow && ' then'}.
                  </legend>
                  <div>
                    {codes.map((item, n) => (
                      <label key={item} className={`is-${outcomesNow[n]}`}>
                        <input
                          type="radio"
                          name="design"
                          value={item}
                          checked={item === code}
                          onChange={() => change({ code: item })}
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
                    <li className="is-fine">Safe</li>
                    <li className="is-waits">Can leave them waiting</li>
                    <li className="is-twice">Can charge twice</li>
                  </ul>
                </fieldset>
              ) : (
                <p className="designs">
                  2 of the 16 designs are safe. Find one, and you’ll see them all.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="pay__more">
          <div className="pay__links">
            {open && copy}
            {open && (
              <button type="button" className="text-button" onClick={startOver}>
                Start over
              </button>
            )}
            <a href={PATTERN}>Read about the pattern</a>
            <span>A model to learn from, not a system from work.</span>
          </div>
          <Model />
        </div>
      </div>
    </section>
  );
}
