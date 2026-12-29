import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import portrait from '../assets/utsab.webp';
import BreakButton from '../components/BreakButton';
import Contact from '../components/Contact';
import Gone from '../components/Gone';
import Lanes from '../components/Lanes';
import Moments from '../components/Moments';
import Open from '../components/Open';
import Part from '../components/Part';
import PayTeaser from '../components/PayTeaser';
import SEO from '../components/SEO';
import {
  blurbs,
  building,
  career,
  chosenPosts,
  claims,
  EMAIL,
  GITHUB,
  leading,
  LINKEDIN,
  personSchema,
  tools,
} from '../data/site';
import { getPost, tidy, topicOf } from '../lib/posts';
import type { PostMeta } from '../types/blog';

function Intro() {
  return (
    <section className="intro" id="about">
      <div className="wrap intro__top">
        <Part id="photo" className="intro__photo">
          <img
            src={portrait}
            width={136}
            height={136}
            alt="Utsab Pant"
            // React 18 passes this one through only in lower case.
            {...{ fetchpriority: 'high' }}
          />
        </Part>
        <Part id="intro" className="intro__words">
          <div className="intro__name">
            <h1>Utsab Pant</h1>
            <p className="intro__role">Leader, engineer, architect</p>
          </div>
          <p className="intro__claim">{claims.top.claim}</p>
          <p className="intro__more">{claims.top.more}</p>
          <div className="actions">
            <a className="button" href={`mailto:${EMAIL}`} data-life="">
              Email me
            </a>
            <BreakButton>Break this page</BreakButton>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </div>
          <p className="intro__facts">
            12+ years in software. AWS Certified Solutions Architect and Certified Scrum Product
            Owner.
          </p>
        </Part>
        <Part id="career" className="career">
          <h2 className="sr-only">Career</h2>
          <ol>
            {career.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </Part>
      </div>
    </section>
  );
}

function Lead() {
  return (
    <section className="lead" id="work" aria-labelledby="lead">
      <div className="wrap">
        <div className="lead__top">
          <header className="say">
            <h2 id="lead">How I lead</h2>
            <p className="say__claim">{claims.lead.claim}</p>
            <p>{claims.lead.more}</p>
          </header>
          <ul className="beliefs">
            {leading.map(({ title, text, slug }) => (
              <li key={slug}>
                <h3>
                  <Link to={`/blog/${slug}`}>{title}</Link>
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <Moments />
      </div>
    </section>
  );
}

function Build() {
  return (
    <section className="wrap section build" id="build" aria-labelledby="build-title">
      <header className="say">
        <h2 id="build-title">What I build</h2>
        <p className="say__claim">{claims.build.claim}</p>
        <p>{claims.build.more}</p>
      </header>
      <div className="build__sides">
        <ul className="beliefs">
          {building.map(({ title, text, project }) => (
            <li key={project}>
              <h3>
                <Link to={`/projects#${project}`}>{title}</Link>
              </h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <PayTeaser />
      </div>
      <p className="build__day">
        I care most about what happens when one part fails. This page is built that way too.{' '}
        <BreakButton plain>Break it and see</BreakButton>
      </p>
      <p className="meta">{tools}</p>
    </section>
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
        <Link to="/blog">All posts</Link>
      </header>
      <div className="stories">
        <div className="stories__lead">
          <Lanes />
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

export default function Home() {
  // The payment and the two demos used to be on this page, and links to them are still out there.
  const { hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (/^#pay\b/.test(hash)) navigate(`/payments${hash}`, { replace: true });
    if (/^#(try-|hands-on)/.test(hash)) navigate(`/projects${hash}`, { replace: true });
  }, [hash, navigate]);
  return (
    <>
      <SEO path="/" image="/social-home.png" schema={personSchema} />
      <Gone />
      <Intro />
      <Part id="apps">
        <Open />
      </Part>
      <Part id="lead">
        <Lead />
      </Part>
      <Part id="build">
        <Build />
      </Part>
      <Part id="writing">
        <Writing />
      </Part>
      <Part id="contact">
        <Contact />
      </Part>
    </>
  );
}
