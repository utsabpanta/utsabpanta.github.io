import { useCallback, useEffect, useRef, useState } from 'react';
import { legsOf, routeOf, type LayoutName } from '../data/pay';
import { useActive } from './hooks';
import { pointAt } from './lines';
import { isStill, useMotion } from './motion';
import { START, type Move } from './payments';

const LEG = 460;
/** After each move, so that its line can be read. */
const REST = 280;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Plays a run of moves on the picture, one after the other, for as long as it can be seen. */
export function usePlayer(moves: Move[]) {
  const picture = useRef<HTMLDivElement>(null);
  const active = useActive(picture);
  const moving = useMotion();
  /** How many moves have happened. The page is made with the whole run on it. */
  const [shown, setShown] = useState(moves.length);
  /** The one under way has reached the far end, where it takes effect. */
  const [landed, setLanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const move = playing ? moves[shown] : undefined;

  /** Goes to a point in the run, and on from there. */
  const play = useCallback((from: number, end: number) => {
    setLanded(false);
    setShown(isStill() ? end : from);
    setPlaying(!isStill());
  }, []);

  const goTo = useCallback((to: number) => {
    setLanded(false);
    setShown(to);
    setPlaying(false);
  }, []);

  // The switch in the header can be pressed halfway through.
  useEffect(() => {
    if (!moving && playing) goTo(moves.length);
  }, [goTo, moves, moving, playing]);

  useEffect(() => {
    if (!active || !move) return;
    const squares = [...picture.current!.querySelectorAll<SVGElement>('[data-square]')];
    const route = routeOf(move);
    const count = Math.max(1, route.length - 1);
    // A question has its answer at the far end. Anything else counts when it arrives.
    const lands = route.length === 3 ? 0.5 : 1;
    const ways = squares.map(({ dataset }) => legsOf(route, dataset.square as LayoutName));
    let start = 0;
    let there = false;
    let frame = requestAnimationFrame(function tick(now) {
      start ||= now;
      const share = Math.min(1, (now - start) / (LEG * count));
      const leg = Math.min(count - 1, Math.floor(share * count));
      squares.forEach((square, i) => {
        const line = ways[i][leg];
        square.style.visibility = line && share < 1 ? 'visible' : 'hidden';
        if (!line) return;
        const [x, y] = pointAt(line, ease(share * count - leg));
        square.setAttribute('transform', `translate(${x} ${y})`);
      });
      if (share >= lands && !there) {
        there = true;
        setLanded(true);
      }
      if (now - start < LEG * count + REST) {
        frame = requestAnimationFrame(tick);
        return;
      }
      setLanded(false);
      setShown(shown + 1);
      if (shown + 1 === moves.length) setPlaying(false);
    });
    return () => {
      cancelAnimationFrame(frame);
      squares.forEach((square) => {
        square.style.visibility = 'hidden';
      });
    };
  }, [active, move, moves, shown]);

  const last = move ?? moves[shown - 1];
  return {
    picture,
    active,
    playing,
    shown,
    /** The move under way, or the one that has just happened. */
    move: last,
    state: move && !landed ? (moves[shown - 1]?.next ?? START) : (last?.next ?? START),
    play,
    goTo,
  };
}
