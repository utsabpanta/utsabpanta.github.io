/**
 * Three calls a lead makes. The answers are the ones in my posts, in shorter words:
 * technically-sharp-engineering-manager.md and technical-debt-as-leadership.md.
 */

/** How far into the work I go. */
export type Place = 'out' | 'beside' | 'in';

export const stepIn: { label: string; place: Place; lead: string; reason: string }[] = [
  {
    label: 'A ticket is running late',
    place: 'out',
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
    place: 'out',
    lead: 'I get out of the way.',
    reason:
      'If the team can’t ship without me, I’m the bottleneck. They need a clear goal and room to reach it, not my sign-off.',
  },
];

/** What happens to the debt, and so which line it follows. */
export type Course = 'pay' | 'pass' | 'live';

export const debts: { label: string; course: Course; lead: string; reason: string }[] = [
  {
    label: 'Every feature has to touch it',
    course: 'pay',
    lead: 'Pay it down now.',
    reason:
      'It slows all the work that comes after it, and the cost compounds. I’d give it a fixed block of time, and tell stakeholders what they get for it.',
  },
  {
    label: 'It keeps causing incidents',
    course: 'pay',
    lead: 'Pay it down, and own it.',
    reason:
      'If I pushed for the shortcut that led here, I say so. Then I make room for the team to fix it properly.',
  },
  {
    label: 'It’s messy and changes often',
    course: 'pass',
    lead: 'Fix it as we pass.',
    reason:
      'Every change leaves that code a little better. It doesn’t need a project of its own, but it does have to be a habit.',
  },
  {
    label: 'It’s old, but it works',
    course: 'live',
    lead: 'Live with it.',
    reason:
      'Dated code that does its job isn’t urgent. I’d write the decision down, along with what would make us look again.',
  },
  {
    label: 'We’re about to replace it',
    course: 'live',
    lead: 'Leave it alone.',
    reason: 'Fixing something on its way out costs more than living with it a little longer.',
  },
];
