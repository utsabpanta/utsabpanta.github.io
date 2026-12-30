import { Link } from 'react-router-dom';
import Catalog from '../components/Catalog';
import Contact from '../components/Contact';
import { DrillResults, RunTape } from '../components/Evidence';
import Mark from '../components/Mark';
import PageHead from '../components/PageHead';
import SEO from '../components/SEO';
import Stage from '../components/Stage';
import { openProjects, type OpenProject } from '../data/open';
import {
  alarmdrill,
  awsSystemDesign,
  projectGroups,
  tracebird,
  type Project,
} from '../data/projects';
import { GITHUB, tools } from '../data/site';

/** These have something to try. */
const demos = [awsSystemDesign, alarmdrill, tracebird];

/** These have pictures, and a button that opens them. */
const isOpen = (project: Project): project is OpenProject =>
  openProjects.some(({ name }) => name === project.name);

export default function Projects() {
  return (
    <>
      <SEO
        title="Projects"
        description="Open-source projects by Utsab Pant: an AWS system design reference, a runnable multi-tenant architecture, a virtual trek in Nepal, two browser games, a learning app for kids, a news page, and tools for testing and for working with agents."
        path="/projects"
      />
      <PageHead mark="system-design-prototypes">
        <h1>Projects</h1>
        <p>
          Open-source work, from an AWS reference to a racing game. Everything is on{' '}
          <a href={GITHUB}>GitHub</a>, and several run right in your browser.
        </p>
        <p>Tools I work with: {tools}.</p>
      </PageHead>
      <div className="wrap page">
        {projectGroups.map(({ title, projects }) => (
          <section key={title} className="group" aria-label={title}>
            <h2>{title}</h2>
            <ul>
              {projects.map((project) => (
                <li
                  key={project.name}
                  id={project.name}
                  className={demos.includes(project) ? 'project-row is-major' : 'project-row'}
                >
                  <Mark name={project.name} />
                  <h3>
                    <a href={project.live ?? project.href}>
                      <span>{project.title ?? project.name}</span>
                    </a>
                  </h3>
                  <p>{project.text}</p>
                  {isOpen(project) && <p className="project-row__built">{project.built}</p>}
                  <p className="meta">
                    <span>{project.stack.join(', ')}</span>
                    {project.live && (
                      <a href={project.live}>
                        {isOpen(project) ? project.verb : 'Try it in your browser'}
                      </a>
                    )}
                    <a
                      href={project.href}
                      aria-label={`The code for ${project.title ?? project.name}`}
                    >
                      Code
                    </a>
                    {project.post && (
                      <Link to={`/blog/${project.post.slug}`}>{project.post.label}</Link>
                    )}
                    {demos.includes(project) && (
                      <Link to={project === awsSystemDesign ? '/payments' : `#try-${project.name}`}>
                        {project === awsSystemDesign
                          ? 'Try to charge a customer twice'
                          : 'Try it on this page'}
                      </Link>
                    )}
                  </p>
                  {isOpen(project) && project.frames.length > 0 && (
                    <div className="film" aria-hidden>
                      {project.frames.map(({ src, name }) => (
                        <img key={name} src={src} alt="" width={960} height={540} loading="lazy" />
                      ))}
                    </div>
                  )}
                  {project === awsSystemDesign && <Catalog />}
                  {project === alarmdrill && <DrillResults />}
                  {project === tracebird && <RunTape />}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <Stage />
      <Contact />
    </>
  );
}
