import { Link } from 'react-router-dom';
import Catalog from '../components/Catalog';
import { DrillResults, RunTape } from '../components/Evidence';
import Mark from '../components/Mark';
import PageHead from '../components/PageHead';
import SEO from '../components/SEO';
import { alarmdrill, awsSystemDesign, projectGroups, tracebird } from '../data/projects';
import { GITHUB } from '../data/site';

/** These have a demo on the home page. */
const demos = [awsSystemDesign, alarmdrill, tracebird];

export default function Projects() {
  return (
    <>
      <SEO
        title="Projects"
        description="Open-source projects by Utsab Pant: an AWS system design reference, a runnable multi-tenant architecture, a router for AWS Lambda, and tools for testing and for working with agents."
        path="/projects"
      />
      <PageHead>
        <h1>Projects</h1>
        <p>
          Open-source work, from an AWS reference to testing tools. Three have a demo on the home
          page, and everything is on <a href={GITHUB}>GitHub</a>.
        </p>
      </PageHead>
      <div className="wrap page">
        {projectGroups.map(({ title, projects }) => (
          <section key={title} className="group" data-reveal="" aria-label={title}>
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
                    <a href={project.href}>
                      <span>{project.name}</span>
                    </a>
                  </h3>
                  <p>{project.text}</p>
                  <p className="meta">
                    <span>{project.stack.join(', ')}</span>
                    {project.live && <a href={project.live}>Try it in your browser</a>}
                    {project.post && (
                      <Link to={`/blog/${project.post.slug}`}>{project.post.label}</Link>
                    )}
                    {demos.includes(project) && (
                      <Link to={`/#try-${project.name}`}>Try it on the home page</Link>
                    )}
                  </p>
                  {project === awsSystemDesign && <Catalog />}
                  {project === alarmdrill && <DrillResults />}
                  {project === tracebird && <RunTape />}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
