import { useRef, useState } from 'react';
import { faults, pipes, routes, shop, type Part, type Pipe } from '../data/demos';
import { useActive } from '../lib/hooks';

const parts = Object.keys(shop) as Part[];
const lines = Object.keys(pipes) as Pipe[];

const order = (n: number) => ({ '--i': n }) as React.CSSProperties;
const five = [0, 1, 2, 3, 4];

/** Five requests on their way, spread evenly. The ones that fail turn red there and come back. */
function Requests({
  route,
  seconds,
  failing = 0,
  back = route,
}: {
  route: keyof typeof routes;
  seconds: number;
  failing?: number;
  back?: keyof typeof routes;
}) {
  return five.map((n) => {
    const fails = n < failing;
    const time = {
      dur: `${fails ? seconds * 2 : seconds}s`,
      begin: `${(-n * seconds) / (fails ? failing / 2 : 5)}s`,
      repeatCount: 'indefinite',
    };
    return (
      <rect
        key={n}
        className={fails ? 'request is-failing' : 'request'}
        x={-5}
        y={-5}
        width={10}
        height={10}
      >
        <animateMotion path={routes[fails ? back : route]} {...time} />
        {fails && (
          <animate
            attributeName="fill"
            values="#ffffff;#ff8b78"
            keyTimes="0;0.5"
            calcMode="discrete"
            {...time}
          />
        )}
      </rect>
    );
  });
}

/** alarmdrill's practice shop. Break a part of it and see whether anyone is told. */
export default function BreakDemo({ shown }: { shown: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [tried, setTried] = useState<number[]>([]);
  const picture = useRef<HTMLDivElement>(null);
  const moving = useActive(picture, 0.2);

  const last = useRef(0);

  const choose = (index: number) => {
    last.current = index;
    setChosen(index);
    setTried((before) => (before.includes(index) ? before : [...before, index]));
  };
  const fault = chosen === null ? null : faults[chosen];
  const seenAll = tried.length === faults.length;

  /** The next one that hasn't been tried, or the one after the last. */
  const breakNext = () => {
    const untried = faults.findIndex((_, i) => !tried.includes(i));
    choose(untried === -1 ? (last.current + 1) % faults.length : untried);
  };

  return (
    <div className="demo">
      <h3>Break this coffee shop. Will anyone be told?</h3>
      <fieldset className="picker">
        <legend className="sr-only">Choose what to break</legend>
        {faults.map(({ label }, i) => (
          <label key={label}>
            <input type="radio" name="fault" checked={i === chosen} onChange={() => choose(i)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <div className="demo__picture" ref={picture} data-reveal>
        <svg className="map map--shop" viewBox="-2 -2 440 398" aria-hidden>
          {lines.map((line, i) => (
            <path
              key={line}
              d={pipes[line]}
              pathLength={1}
              style={order(i)}
              className={`edge edge--line ${fault?.hit.includes(line) ? 'is-fault' : ''} ${fault?.spare?.includes(line) ? 'is-seen' : ''}`}
            />
          ))}
          {moving && shown && (
            <g
              key={`requests-${chosen}`}
              className="requests"
              style={tried.length > 0 ? { animationDelay: '0.1s' } : undefined}
            >
              <Requests route="buy" {...(fault?.buy ?? { seconds: 5 })} />
              <Requests route={fault?.browse ?? 'browse'} seconds={4} />
            </g>
          )}
          {parts.map((part, i) => {
            const { x, y, name, sub } = shop[part];
            const outside = part === 'customers' || part === 'processor';
            const broken = fault?.broken === part;
            return (
              <g
                key={part}
                className={`node ${outside ? 'node--outside' : ''} ${broken ? 'is-current is-fault' : ''}`}
                transform={`translate(${x} ${y})`}
                style={order(i)}
              >
                <g>
                  {/* A new fault mounts what's inside again, so that each one shakes the box. */}
                  <g key={broken ? chosen : 'whole'} className={broken ? 'is-shaken' : undefined}>
                    <rect className="node__box" width={132} height={50} />
                    <text className="node__name" x={11} y={21}>
                      {name}
                    </text>
                    <text className="node__sub" x={11} y={38}>
                      {sub}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
          <g
            key={`pager-${chosen}`}
            className={`pager ${fault?.alert ? 'is-ringing' : ''}`}
            transform="translate(152 344)"
          >
            <rect width={284} height={50} />
            <text className="node__sub" x={14} y={20}>
              On-call phone
            </text>
            <text className="node__name" x={14} y={38}>
              {fault?.alert ?? (fault ? 'Still silent' : 'Silent')}
            </text>
          </g>
        </svg>
      </div>

      <div className="demo__caption" aria-live="polite" aria-atomic="true">
        {fault ? (
          <div key={chosen}>
            <p className="demo__lead">{fault.alert ? 'The phone rings.' : 'Nobody is told.'}</p>
            <p>
              {fault.customers} {fault.lesson}
            </p>
          </div>
        ) : (
          <div key={seenAll ? 'all' : 'quiet'}>
            {seenAll ? (
              <p>
                It works again. You’ve seen all four faults, and two of them never reached anyone.
                Those are the gaps alarmdrill looks for.
              </p>
            ) : (
              <p>Everything works and the phone is quiet. Pick a fault and see whether it rings.</p>
            )}
          </div>
        )}
      </div>
      <div className="demo__buttons">
        <button
          type="button"
          className="button button--next"
          onClick={() => (fault ? setChosen(null) : breakNext())}
        >
          {fault ? 'Put it back' : seenAll ? 'Break it again' : 'Break something'}
        </button>
      </div>
      {tried.length > 0 && (
        <ul className="tally" aria-label="What you have tried">
          {faults.map(({ label, alert }, i) => (
            <li key={label} className={tried.includes(i) ? (alert ? 'is-heard' : 'is-missed') : ''}>
              {label}
              <span>{tried.includes(i) ? (alert ? 'Phone rang' : 'Silent') : 'Not tried yet'}</span>
            </li>
          ))}
        </ul>
      )}
      <details className="trace__words">
        <summary>Read this as text</summary>
        <p>
          Customers come in through a gateway. It sends orders to checkout, and people who are
          looking around to the catalog. Checkout charges cards through payments, which calls a card
          processor outside the shop, and saves each order in the database. The catalog reads from
          the cache and the database.
        </p>
        <ul>
          {faults.map(({ label, alert, customers, lesson }) => (
            <li key={label}>
              <strong>{label}:</strong> {customers} {alert ? `The alert is ${alert}.` : 'No alert.'}{' '}
              {lesson}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
