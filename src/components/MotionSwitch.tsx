import { toggleMotion, useMotion, useSystemStill } from '../lib/motion';

/** Anything that moves by itself needs a way to stop it. The system setting already does. */
export default function MotionSwitch({ named }: { named?: boolean }) {
  const moving = useMotion();
  const systemStill = useSystemStill();
  if (systemStill) return null;
  const name = moving ? 'Pause animation' : 'Play animation';
  return (
    <button
      type="button"
      className="motion-switch"
      onClick={toggleMotion}
      aria-label={named ? undefined : name}
    >
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <path d={moving ? 'M5 4h3.5v12H5zM11.5 4H15v12h-3.5z' : 'M6 3.5 16 10 6 16.5z'} />
      </svg>
      {named && name}
    </button>
  );
}
