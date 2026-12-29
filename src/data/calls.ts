/**
 * Five moments in a lead's week. The answers are the ones in my post, in shorter words:
 * technically-sharp-engineering-manager.md.
 */

/** How far into the work I go. */
export type Place = 'back' | 'beside' | 'both';

export const stepIn: { label: string; place: Place; lead: string; reason: string }[] = [
  {
    label: 'A ticket is running late',
    place: 'back',
    lead: 'I leave it with its owner.',
    reason:
      'Taking it over might be faster, once. I’d rather ask what’s slowing them down, and clear that out of the way.',
  },
  {
    label: 'Everyone waits for my approval',
    place: 'back',
    lead: 'I get out of the way.',
    reason:
      'If the team can’t ship without me, I’m the bottleneck. They need a clear goal and room to reach it, not my sign-off.',
  },
  {
    label: 'An engineer is stuck',
    place: 'beside',
    lead: 'I coach.',
    reason:
      'I ask questions until the problem looks different. Fifteen good minutes can save hours, and the solution is still theirs.',
  },
  {
    label: 'We’re weighing a new framework',
    place: 'both',
    lead: 'I coach, and step in as needed.',
    reason:
      'The decision is the team’s. When they need more to go on, I build a proof of concept. I’ve done that, and it showed me what a migration would really take.',
  },
  {
    label: 'A design spans several teams',
    place: 'both',
    lead: 'I coach the engineers, and step in as needed.',
    reason:
      'Sometimes that means building a proof of concept. A quick fix in one place can cost years in another, so I look for the risks that no single team can see.',
  },
];
