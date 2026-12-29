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

/** Enough of the picture is on screen to follow what happens on it. */
const SHARE = 0.4;
const isInSight = (picture: HTMLElement) => {
  const { top, bottom, height } = picture.getBoundingClientRect();
  return Math.min(bottom, window.innerHeight) - Math.max(top, 0) >= height * SHARE;
};

/**
 * Plays moves on the picture, one after the other. When the picture is out of sight there is
 * nothing to follow, so they have happened at once.
 */
export function usePlayer(moves: Move[]) {
  const picture = useRef<HTMLDivElement>(null);
  const active = useActive(picture, SHARE);
  const moving = useMotion();
  /** How many moves have happened. */
  const [shown, setShown] = useState(0);
  /** The one under way has reached the far end, where it takes effect. */
  const [landed, setLanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const pace = useRef(1);
  /** How far into the move it is, so that it goes on from there after a pause. */
  const elapsed = useRef(0);
  const move = playing ? moves[shown] : undefined;

  const goTo = useCallback((to: number) => {
    elapsed.current = 0;
    setLanded(false);
    setHeld(false);
    setPlaying(false);
    setShown(to);
  }, []);

  /** From one point in the run to its end. `coming` is for a picture that is being scrolled to. */
  const play = useCallback(
    (from: number, end: number, speed = 1, coming = false) => {
      const plays = !isStill() && (coming || isInSight(picture.current!));
      pace.current = speed;
      goTo(plays ? from : end);
      setPlaying(plays && from < end);
    },
    [goTo]
  );

  // The switch in the header can be pressed halfway through.
  useEffect(() => {
    if (!moving && playing) goTo(moves.length);
  }, [goTo, moves, moving, playing]);

  // Someone who scrolls away finds it finished. In another tab, it waits.
  const wasActive = useRef(false);
  useEffect(() => {
    if (wasActive.current && !active && playing && !held && !document.hidden) goTo(moves.length);
    wasActive.current = active;
  }, [active, goTo, held, moves, playing]);

  useEffect(() => {
    if (!active || !move || held) return;
    const squares = [...picture.current!.querySelectorAll<SVGElement>('[data-square]')];
    const route = routeOf(move);
    // A server dies where it stands, so there is no way to go.
    const count = route.length - 1;
    const travel = Math.max(0, count) * LEG;
    // A question has its answer at the far end. Anything else counts when it arrives.
    const lands = route.length === 3 ? travel / 2 : travel;
    const ways = squares.map(({ dataset }) => legsOf(route, dataset.square as LayoutName));
    let before = 0;
    let there = elapsed.current > lands;
    let frame = requestAnimationFrame(function tick(now) {
      if (before) elapsed.current += (now - before) * pace.current;
      before = now;
      const at = Math.min(travel, elapsed.current);
      const leg = Math.min(count - 1, Math.floor(at / LEG));
      squares.forEach((square, i) => {
        const line = ways[i][leg];
        square.style.visibility = line && at < travel ? 'visible' : 'hidden';
        if (!line) return;
        const [x, y] = pointAt(line, ease(at / LEG - leg));
        square.setAttribute('transform', `translate(${x} ${y})`);
      });
      if (at >= lands && !there) {
        there = true;
        setLanded(true);
      }
      if (elapsed.current < travel + REST) {
        frame = requestAnimationFrame(tick);
        return;
      }
      elapsed.current = 0;
      setLanded(false);
      setShown(shown + 1);
      if (shown + 1 === moves.length) setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [active, held, move, moves, shown]);

  // A paused square stays where it is. It goes when its move is over, or when another one starts.
  useEffect(
    () => () => {
      picture.current?.querySelectorAll<SVGElement>('[data-square]').forEach((square) => {
        square.style.visibility = 'hidden';
      });
    },
    [move]
  );

  const last = move ?? moves[shown - 1];
  return {
    picture,
    moving,
    playing,
    held,
    hold: setHeld,
    shown,
    /** Everything has happened, and the last of it has arrived. */
    done: !playing && shown === moves.length,
    /** The move under way, or the one that has just happened. */
    move: last,
    state: move && !landed ? (moves[shown - 1]?.next ?? START) : (last?.next ?? START),
    play,
    goTo,
  };
}
