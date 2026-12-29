/**
 * Five moments in a lead's week. The answers are the ones in my post, in shorter words:
 * technically-sharp-engineering-manager.md.
 */

/** How far into the work I go. */
export type Place = 'back' | 'beside' | 'in';

export const stepIn: { label: string; place: Place; lead: string; reason: string }[] = [
  {
    label: 'A ticket is running late',
    place: 'back',
    lead: 'I leave it with its owner.',
    reason:
      'Taking it over might be faster, once. I’d rather ask what’s slowing them down, and clear that out of the way.',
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
    place: 'in',
    lead: 'I build the proof of concept.',
    reason:
      'I’ve done this one. It showed me what a migration would really take. It was there to inform the team’s decision, not to make it.',
  },
  {
    label: 'A design spans several teams',
    place: 'in',
    lead: 'I join as an architect.',
    reason:
      'A quick fix in one place can cost years in another. I look for that, and for the risks between teams that no single team can see.',
  },
  {
    label: 'Everyone waits for my approval',
    place: 'back',
    lead: 'I get out of the way.',
    reason:
      'If the team can’t ship without me, I’m the bottleneck. They need a clear goal and room to reach it, not my sign-off.',
  },
];
