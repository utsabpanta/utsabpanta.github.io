/** The news page’s own idea: a story as a line, and a mark where you stopped reading. */
export default function NewsFigure({ href }: { href: string }) {
  return (
    <a className="reel__picture news" href={href} tabIndex={-1} aria-hidden>
      <span className="news__new">2 new</span>
      <span className="news__title">Here’s what changed since you last looked.</span>
      <span className="news__line">
        <span className="news__stop">
          <b>Friday</b>
          First report
        </span>
        <span className="news__stop">
          <b>Saturday</b>
          An update
        </span>
        <span className="news__stop is-here">
          <b>Sunday</b>
          You stopped here
        </span>
        <span className="news__stop is-new">
          <b>Today</b>
          Two outlets
        </span>
      </span>
    </a>
  );
}
