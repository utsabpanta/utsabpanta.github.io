import { useState } from 'react';
import { Link } from 'react-router-dom';
import portrait from '../assets/utsab.webp';
import EventFigure from '../components/EventFigure';
import Lanes from '../components/Lanes';
import SEO from '../components/SEO';
import Stage from '../components/Stage';
import Traffic from '../components/Traffic';
import {
  blurbs,
  building,
  career,
  chosenPosts,
  EMAIL,
  GITHUB,
  leading,
  LINKEDIN,
  personSchema,
  tools,
} from '../data/site';
import { allPosts, getPost, tidy, topicOf } from '../lib/posts';
import type { PostMeta } from '../types/blog';

function Intro() {
  return (
    <section className="intro" id="about">
      <Traffic />
      <div className="wrap">
        <div className="intro__top">
          <span className="intro__photo" data-solid>
            <img
              src={portrait}
              width={136}
              height={136}
              alt="Utsab Pant"
              // React 18 passes this one through only in lower case.
              {...{ fetchpriority: 'high' }}
            />
          </span>
          <div className="intro__words" data-solid-parts>
            <h1>Utsab Pant</h1>
            <p className="intro__role">Leader, engineer, architect</p>
            <p className="intro__claim">
              I build <em>teams</em> the way I build <em>systems</em>:{' '}
              <span>to perform when the stakes are highest.</span>
            </p>
            <p className="intro__more">
              At one end, an AP exam. At the other, a student waiting for the score. My teams build
              the scoring systems in between.
            </p>
            <p className="actions">
              <a className="button" href={`mailto:${EMAIL}`}>
                Email me
              </a>
              <a href={LINKEDIN}>LinkedIn</a>
              <a href={GITHUB}>GitHub</a>
            </p>
          </div>
          <div className="career" data-solid>
            <h2 className="sr-only">Career</h2>
            <ol>
              {career.map(({ title, text }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function LeadAndBuild() {
  return (
    <div className="duo" id="work">
      <section className="duo__lead" data-reveal="" aria-labelledby="lead">
        <h2 id="lead">How I lead</h2>
        <p>I was an engineer first. These four beliefs come from both sides of the job.</p>
        <ul>
          {leading.map(({ title, text, slug }) => (
            <li key={slug}>
              <h3>
                <Link to={`/blog/${slug}`}>{title}</Link>
              </h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="duo__build" data-reveal="" aria-labelledby="build">
        <h2 id="build">What I build</h2>
        <p>
          Systems that hold up on a bad day. I care most about what happens when one part fails.
        </p>
        <ul>
          {building.map(({ title, text, project }) => (
            <li key={project}>
              <h3>
                <Link to={`/projects#${project}`}>{title}</Link>
              </h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <div className="duo__skills">
          <p>
            12+ years in software. AWS Certified Solutions Architect and Certified Scrum Product
            Owner.
          </p>
          <p className="meta">{tools}</p>
        </div>
      </section>
      <i className="duo__seam" aria-hidden />
    </div>
  );
}

function Writing() {
  const [lead, ...rest] = chosenPosts.flatMap((slug) => getPost(slug) ?? []);
  const story = (post: PostMeta) => (
    <>
      <h3>
        <Link to={`/blog/${post.slug}`}>
          <span>{tidy(post.title)}</span>
        </Link>
      </h3>
      <p>{blurbs[post.slug] ?? tidy(post.excerpt)}</p>
      <p className="meta">
        {topicOf(post)}, {post.readTime} min
      </p>
    </>
  );
  return (
    <section className="wrap section" id="writing" aria-labelledby="writing-title">
      <header className="section__head">
        <h2 id="writing-title">Writing</h2>
        <Link to="/blog">All {allPosts.length} posts</Link>
      </header>
      <div className="stories" data-reveal="">
        <div className="stories__lead">
          <EventFigure />
          {story(lead)}
        </div>
        <ul>
          {rest.map((post) => (
            <li key={post.slug}>{story(post)}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The address is on the page as text, so it can still be selected by hand.
    }
  };

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap contact__inner" data-reveal="">
        <div>
          <h2 id="contact-title">Say hello</h2>
          <p>Building something hard, or disagreeing with a post? I’d like to hear about it.</p>
        </div>
        <div>
          <p className="contact__address">
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
          <div className="actions">
            <button type="button" className="text-button" onClick={copy}>
              <span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span>
            </button>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <SEO path="/" schema={personSchema} />
      <Intro />
      <LeadAndBuild />
      <Lanes />
      <Stage />
      <Writing />
      <Contact />
    </>
  );
}
