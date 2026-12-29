export const EMAIL = 'utsabpant@utsabpant.com';
export const GITHUB = 'https://github.com/utsabpanta';
export const LINKEDIN = 'https://www.linkedin.com/in/utsab-pant-00415b71';
export const SITE_URL = 'https://utsabpant.com';
export const ROLE = 'Senior Software Engineering Manager';

export const DESCRIPTION =
  'Utsab Pant is a Senior Software Engineering Manager at College Board, leading the engineering teams behind AP scoring. He writes about software architecture, engineering leadership and agentic engineering.';

export const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Utsab Pant',
  url: SITE_URL,
  jobTitle: ROLE,
  worksFor: { '@type': 'Organization', name: 'College Board' },
  description: DESCRIPTION,
  knowsAbout: [
    'Software Architecture',
    'AWS',
    'Distributed Systems',
    'Event-Driven Architecture',
    'Engineering Leadership',
    'Serverless',
    'TypeScript',
    'Agentic Engineering',
  ],
  sameAs: [LINKEDIN, GITHUB],
};

/** Three ways to introduce myself, for the reader to choose from. */
export const claims: { label: string; claim: string; more: string }[] = [
  {
    label: 'Systems',
    claim: 'I turn hard problems into simple systems, and engineers into leaders.',
    more: 'I set the direction and raise the bar for how software gets built. When the work calls for it, I step in as a principal engineer or architect.',
  },
  {
    label: 'People',
    claim: 'Great software starts with the people who build it.',
    more: 'I build teams, help people grow, and trust them with real ownership. I stay close to the code, but I don’t micromanage.',
  },
  {
    label: 'Direction',
    claim: 'Clear direction. Strong engineers. Software that holds up.',
    more: 'I make the goals clear, then give people room to reach them. After 12+ years, I’ve never stopped being an engineer.',
  },
];

/** Newest first, drawn as a line that starts where I am now. */
export const career: { title: string; text: string }[] = [
  {
    title: 'Senior engineering manager',
    text: 'Today, at College Board, I lead the teams that run Advanced Placement scoring.',
  },
  {
    title: 'Engineering manager',
    text: 'Joined College Board to manage, and led two teams building content authoring applications.',
  },
  {
    title: 'Lead engineer',
    text: 'Worked up from software engineer to senior to lead, in financial services, industrial automation and manufacturing.',
  },
];

/** Each one is the argument of a post, and links to it. */
export const leading: { title: string; text: string; slug: string }[] = [
  {
    title: 'You can’t coach what you don’t understand.',
    text: 'I read pull requests to see how the system is changing. Before one framework decision, I built the proof of concept myself.',
    slug: 'technically-sharp-engineering-manager',
  },
  {
    title: 'Technical debt belongs to the whole team.',
    text: 'Engineers find it and fix it. Leaders make room for the work and explain why it matters.',
    slug: 'technical-debt-as-leadership',
  },
  {
    title: 'Code review should grow people.',
    text: 'It spreads knowledge and builds shared ownership. It isn’t there to show who’s senior.',
    slug: 'code-review-culture',
  },
  {
    title: 'Speed only counts if you can trust it.',
    text: 'When agents write the code, tests have to prove it, and people read what’s risky.',
    slug: 'how-much-human-review-is-enough',
  },
];

/** Each one points at something open source that shows it. */
export const building: { title: string; text: string; project: string }[] = [
  {
    title: 'Architecture on AWS',
    text: 'An open reference for other engineers: 132 services and 24 complete system designs.',
    project: 'aws-system-design',
  },
  {
    title: 'Distributed systems',
    text: 'A multi-tenant system split into isolated cells, so one failure stays small.',
    project: 'system-design-prototypes',
  },
  {
    title: 'APIs and libraries',
    text: 'A small router for AWS Lambda. One schema gives you both validation and types.',
    project: 'lambda-expressway',
  },
  {
    title: 'Agentic engineering',
    text: 'A factory for AI agents. None ships until it passes tests it was never tuned on.',
    project: 'agent-factory',
  },
];

export const tools =
  'AWS, Kubernetes, Docker, Kafka, PostgreSQL, DynamoDB, Go, Java, C#, Node.js, TypeScript, React, Angular';

/** The posts on the home page: chosen for range, not the latest four. The first one leads. */
export const chosenPosts = [
  'how-much-human-review-is-enough',
  'policy-as-code-for-coding-agents',
  'the-art-of-good-abstractions',
  'api-design-principles',
];

/** Shorter than their own excerpts, so that none of them is cut off. */
export const blurbs: Record<string, string> = {
  'the-art-of-good-abstractions':
    'When code wants to be unified, and when duplication is the right choice.',
  'how-much-human-review-is-enough':
    'I set up a rule that a person has to approve certain edits. When I tested it, software had given the approval.',
  'policy-as-code-for-coding-agents':
    'I wrote rules for the agents in this site’s repo, then set six of them on breaking those rules.',
  'api-design-principles':
    'An API is a contract, and the people who build on it notice every inconsistency.',
};

/** Where to read what a post is about, when it's code. */
export const postCode: Record<string, { label: string; href: string } | undefined> = {
  'policy-as-code-for-coding-agents': {
    label: 'See the files',
    href: `${GITHUB}/utsabpanta.github.io/tree/main/.claude`,
  },
};
