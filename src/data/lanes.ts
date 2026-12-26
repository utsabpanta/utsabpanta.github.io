/** The three review lanes from how-much-human-review-is-enough.md, in that post's own terms. */
export const gates = ['Checks', 'Reviewer', 'Expert', 'Merged'] as const;

export interface Lane {
  name: string;
  /** The gates a change stops at, and when it leaves each one, in seconds. */
  stops: Partial<Record<(typeof gates)[number], number>>;
  lead: string;
}

/** The times follow the lane-1, lane-2 and lane-3 keyframes in index.css. */
export const lanes: Lane[] = [
  {
    name: 'Evidence only',
    stops: { Checks: 0.72, Merged: 1.5 },
    lead: 'Nobody has to read it first.',
  },
  {
    name: 'Review the intent',
    stops: { Checks: 0.78, Reviewer: 1.87, Merged: 2.5 },
    lead: 'One person checks the thinking.',
  },
  {
    name: 'Read every line',
    stops: { Checks: 0.76, Reviewer: 1.9, Expert: 3.23, Merged: 3.7 },
    lead: 'Two people read every line.',
  },
];

export const changes: { label: string; lane: number; reason: string }[] = [
  {
    label: 'Fix a typo in the docs',
    lane: 0,
    reason:
      'A mistake here is small, easy to notice and undone in minutes. Automated checks decide, and a person audits a sample each week.',
  },
  {
    label: 'Fix a bug',
    lane: 1,
    reason:
      'A mistake stays inside one service, and a revert undoes it. The reviewer looks at the goal, the approach and the evidence.',
  },
  {
    label: 'Update a dependency',
    lane: 1,
    reason:
      'It looks mechanical, but it brings in code that nobody on the team wrote. Passing tests say little about what else that code does.',
  },
  {
    label: 'Change how payments work',
    lane: 2,
    reason:
      'A mistake is costly, hard to notice or impossible to undo. So the second reader has to know that system.',
  },
  {
    label: 'Change these rules',
    lane: 2,
    reason:
      'Otherwise someone could edit the list and move their own change into the lane that merges without a person.',
  },
];
