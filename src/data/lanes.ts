/** The three review lanes from how-much-human-review-is-enough.md, in that post's own terms. */
export const gates = ['Checks', 'Reviewer', 'Expert', 'Merged'] as const;

export interface Lane {
  name: string;
  change: string;
  /** The gates a change stops at, and when it leaves each one, in seconds. */
  stops: Partial<Record<(typeof gates)[number], number>>;
}

/** The times follow the lane-1, lane-2 and lane-3 keyframes in index.css. */
export const lanes: Lane[] = [
  { name: 'Fix a typo', change: 'evidence only', stops: { Checks: 0.72, Merged: 1.5 } },
  {
    name: 'Fix a bug',
    change: 'review the intent',
    stops: { Checks: 0.78, Reviewer: 1.87, Merged: 2.5 },
  },
  {
    name: 'Change how payments work',
    change: 'read every line',
    stops: { Checks: 0.76, Reviewer: 1.9, Expert: 3.23, Merged: 3.7 },
  },
];
