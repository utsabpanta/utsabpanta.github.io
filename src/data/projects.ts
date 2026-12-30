import { himalWalk, learning, news, stormbell, sunlap } from './open';
import { GITHUB } from './site';

export interface Project {
  /** The repo, and where the row is on the page. */
  name: string;
  /** What it calls itself, when that isn’t the repo’s name. */
  title?: string;
  href: string;
  live?: string;
  /** The post that explains it. */
  post?: { slug: string; label: string };
  text: string;
  stack: string[];
}

export const awsSystemDesign: Project = {
  name: 'aws-system-design',
  href: `${GITHUB}/aws-system-design`,
  text: 'My open reference for AWS and system design. Press a number to see what’s in it.',
  stack: ['AWS', 'Python diagrams', 'Markdown'],
};

const prototypes: Project = {
  name: 'system-design-prototypes',
  href: `${GITHUB}/system-design-prototypes`,
  text: 'A multi-tenant system split into cells, built with AWS CDK and run on your laptop. Break one cell and the others carry on.',
  stack: ['AWS CDK', 'LocalStack', 'TypeScript'],
};

const expressway: Project = {
  name: 'lambda-expressway',
  href: `${GITHUB}/lambda-expressway`,
  text: 'Express-style routing for AWS Lambda. Validation and types come from your Zod schemas, and the core has no dependencies.',
  stack: ['TypeScript', 'AWS Lambda'],
};

const tripline: Project = {
  name: 'tripline',
  href: `${GITHUB}/tripline`,
  text: 'Finds the bugs your tests would miss, then has Claude Code write tests that catch them. A test counts only once it has failed on the bug.',
  stack: ['TypeScript', 'Mutation testing'],
};

export const alarmdrill: Project = {
  name: 'alarmdrill',
  href: `${GITHUB}/alarmdrill`,
  text: 'Breaks something on purpose, then checks whether your alerts are good enough to find the cause.',
  stack: ['TypeScript', 'Chaos engineering'],
};

const loopcraft: Project = {
  name: 'loopcraft',
  href: `${GITHUB}/loopcraft`,
  live: 'https://utsabpant.com/loopcraft/',
  text: 'An interactive workshop on agentic engineering, in eight hands-on levels.',
  stack: ['TypeScript'],
};

export const tracebird: Project = {
  name: 'tracebird',
  href: `${GITHUB}/tracebird`,
  text: 'A debugger for agent runs that stays on your machine. Step through a run, scrub back, or compare two.',
  stack: ['TypeScript', 'OpenTelemetry'],
};

export const projectGroups: { title: string; projects: Project[] }[] = [
  {
    title: 'Architecture and infrastructure',
    projects: [awsSystemDesign, prototypes, expressway, alarmdrill],
  },
  {
    title: 'Testing and code quality',
    projects: [
      tripline,
      {
        name: 'receipts',
        href: `${GITHUB}/receipts`,
        text: 'Automated code review that comments on a pull request only when it can prove the bug with a failing test.',
        stack: ['Python', 'GitHub Action'],
      },
      {
        name: 'evergreen',
        href: `${GITHUB}/evergreen-migration-agent`,
        text: 'A code migration agent where every commit passes your full test suite. Anything that fails is repaired or rolled back.',
        stack: ['Python', 'Migrations'],
      },
    ],
  },
  {
    title: 'Working with agents',
    projects: [
      {
        name: 'agent-factory',
        href: `${GITHUB}/agent-factory`,
        text: 'Builds an AI agent from a job description, and ships it only if it passes tests it was never tuned on.',
        stack: ['TypeScript', 'Evals'],
      },
      {
        name: 'claude-code-toolkit',
        href: `${GITHUB}/claude-code-toolkit`,
        text: 'Tested safety hooks that stop Claude Code from taking actions your team has ruled out, plus specialist review agents.',
        stack: ['Shell', 'Policy as code'],
      },
      tracebird,
      {
        name: 'personal-assistant',
        href: `${GITHUB}/personal-assistant`,
        text: 'Debriefs your meetings and phones restaurants to place pickup orders. Runs on open models you host yourself, with its rules enforced in code.',
        stack: ['Python', 'Voice agent'],
      },
    ],
  },
  {
    title: 'For everyone',
    projects: [himalWalk, sunlap, stormbell, learning, news],
  },
  {
    title: 'Learning',
    projects: [
      {
        name: 'ai-tutoring',
        href: `${GITHUB}/ai-tutoring`,
        post: { slug: 'ai-in-edtech-teaching-not-shortcuts', label: 'Why I built it' },
        text: 'A Socratic tutor for math, science and writing. It asks questions instead of giving answers, and runs entirely on your own machine.',
        stack: ['TypeScript', 'Local models'],
      },
      {
        name: 'interview-coach',
        href: `${GITHUB}/interview-coach`,
        live: 'https://utsabpant.com/interview-coach/',
        text: 'Spoken interview practice for any job posting, with one thing to fix after each topic. The app is called Callback. No signup and no server.',
        stack: ['Voice', 'Open models'],
      },
      loopcraft,
    ],
  },
];

export const projectCount = projectGroups.reduce((sum, group) => sum + group.projects.length, 0);
