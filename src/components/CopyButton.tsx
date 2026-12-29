import { useEffect, useRef, useState, type ReactNode } from 'react';

type State = 'ready' | 'copied' | 'failed';

/** Copies some text and says whether it worked, both on the button and out loud. */
export default function CopyButton({
  text,
  children = 'Copy',
  what,
  otherwise = 'You can select the text instead.',
  className,
}: {
  text: () => string;
  children?: ReactNode;
  /** The rest of the button's name, for anyone who can't see what it sits next to. */
  what?: string;
  /** What to do when the browser doesn’t allow it. */
  otherwise?: string;
  className?: string;
}) {
  const [state, setState] = useState<State>('ready');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let next: State = 'copied';
    try {
      await navigator.clipboard.writeText(text());
    } catch {
      next = 'failed';
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('ready'), next === 'copied' ? 2000 : 5000);
  };

  return (
    <>
      <button type="button" className={className} onClick={copy}>
        {state === 'ready' ? children : state === 'copied' ? 'Copied' : 'Couldn’t copy'}
        {state === 'ready' && what && <span className="sr-only"> {what}</span>}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' && 'Copied'}
        {state === 'failed' && `Couldn’t copy. ${otherwise}`}
      </span>
    </>
  );
}
