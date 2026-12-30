import { Link } from 'react-router-dom';
import { openProjects } from '../data/open';
import { projectCount } from '../data/projects';
import NewsFigure from './NewsFigure';
import Reel from './Reel';

/** The projects that need no explaining: open one and use it. */
export default function Open() {
  return (
    <section className="wrap section open" id="projects" aria-labelledby="projects-title">
      <header className="section__head">
        <h2 id="projects-title">Things anyone can try</h2>
        <Link to="/projects">All {projectCount} projects</Link>
        <p>
          A trek in Nepal, two games, a learning app for kids and a news page. They open in your
          browser, with no sign-up and no ads.
        </p>
      </header>
      <ul className="open__list">
        {openProjects.map(({ name, title, kind, text, built, live, href, verb, frames }) => (
          <li key={name}>
            {frames.length > 0 ? (
              <Reel frames={frames} of={title} href={live} />
            ) : (
              <NewsFigure href={live} />
            )}
            <div className="open__words">
              <h3>
                <a href={live}>{title}</a>
              </h3>
              <p className="open__kind">{kind}</p>
              <p>{text}</p>
              <p className="open__built">
                <strong>How it’s built:</strong> {built}
              </p>
              <p className="actions">
                <a className="button" href={live}>
                  {verb}
                </a>
                <a href={href} aria-label={`The code for ${title}`}>
                  Code
                </a>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
