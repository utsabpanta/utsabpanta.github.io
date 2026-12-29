import type { Project } from './projects';
import acornMeadow from '../assets/open/acorn-meadow.webp';
import acornQuestion from '../assets/open/acorn-question.webp';
import acornWorlds from '../assets/open/acorn-worlds.webp';
import bellClock from '../assets/open/stormbell-clock.webp';
import bellHarbor from '../assets/open/stormbell-harbor.webp';
import bellPass from '../assets/open/stormbell-pass.webp';
import bellTown from '../assets/open/stormbell-town.webp';
import bellWood from '../assets/open/stormbell-wood.webp';
import bellWorks from '../assets/open/stormbell-works.webp';
import lapMorning from '../assets/open/sunlap-morning.webp';
import lapNight from '../assets/open/sunlap-night.webp';
import lapSunrise from '../assets/open/sunlap-sunrise.webp';
import lapSunset from '../assets/open/sunlap-sunset.webp';
import { GITHUB, SITE_URL } from './site';

export interface Frame {
  src: string;
  name: string;
  /** What it shows, for anyone who can't see it. */
  says: string;
}

/** Something anyone can open and use, engineer or not. */
export interface OpenProject extends Project {
  title: string;
  live: string;
  kind: string;
  /** The button that opens it. */
  verb: string;
  /** What is under the hood, for the reader who looks there. */
  built: string;
  /** Pictures of the real thing. News has a drawing instead, since its headlines change. */
  frames: Frame[];
}

export const sunlap: OpenProject = {
  name: 'sunlap',
  title: 'Sunlap',
  href: `${GITHUB}/sunlap`,
  live: `${SITE_URL}/car-race/`,
  kind: 'Racing game',
  verb: 'Race a lap',
  text: 'Every race is one day long. It starts at sunrise, and the last lap is driven at night with the headlights on.',
  built:
    '3D without a game engine. The race can run with no graphics at all, so tests drive all five tracks by themselves.',
  stack: ['JavaScript', 'WebGL'],
  frames: [
    {
      src: lapSunrise,
      name: 'Sunrise',
      says: 'Six low-poly cars on the starting grid of a race track at sunrise, with full stands on both sides.',
    },
    {
      src: lapMorning,
      name: 'Morning',
      says: 'A blue car in first place on a desert road, with red cliffs ahead.',
    },
    {
      src: lapSunset,
      name: 'Sunset',
      says: 'A red car alone on a country road under a pink sky.',
    },
    {
      src: lapNight,
      name: 'Night',
      says: 'A purple pickup truck driving through a lit city at night.',
    },
  ],
};

export const stormbell: OpenProject = {
  name: 'stormbell',
  title: 'Stormbell',
  href: `${GITHUB}/stormbell`,
  live: `${SITE_URL}/stormbell/`,
  kind: 'Platform game',
  verb: 'Ring the bells',
  text: 'Pim rides a kite through six places, ringing bells to warn people that a storm is coming.',
  built:
    'One file, with every drawing and sound made by code. A small program plays each level to prove it can be finished.',
  stack: ['JavaScript', 'Canvas'],
  frames: [
    {
      src: bellTown,
      name: 'Rooftop Town',
      says: 'Pim hangs from a kite between two rooftops in front of a pale sun.',
    },
    {
      src: bellHarbor,
      name: 'Fog Harbor',
      says: 'Pim stands by a lit bell on a pier in the rain, facing a crab.',
    },
    {
      src: bellWood,
      name: 'Glowcap Wood',
      says: 'Pim leaps past hanging vines in a deep green forest.',
    },
    {
      src: bellClock,
      name: 'The Long Clock',
      says: 'Pim glides by kite inside a clock tower full of turning gears.',
    },
    {
      src: bellPass,
      name: 'Whitecap Pass',
      says: 'Pim flies the kite over snowy mountain peaks in a strong wind.',
    },
    {
      src: bellWorks,
      name: 'The Stormworks',
      says: 'Pim faces a tall machine with eyes and a mustache in the rain.',
    },
  ],
};

export const news: OpenProject = {
  name: 'news',
  title: 'Still Developing',
  href: `${GITHUB}/news`,
  live: `${SITE_URL}/news/`,
  kind: 'News',
  verb: 'Catch up on the news',
  text: 'Shows what changed in a story since you last looked, from the headlines of 50 outlets.',
  built:
    'No AI, no accounts and no server. It groups headlines by the words they share, and your place stays in your browser.',
  stack: ['JavaScript', 'GitHub Actions'],
  frames: [],
};

export const learning: OpenProject = {
  name: 'interactive-learning',
  title: 'Acorn & Comet',
  href: `${GITHUB}/interactive-learning`,
  live: `${SITE_URL}/interactive-learning/`,
  kind: 'Interactive learning for kids',
  verb: 'Start learning',
  text: 'Reading, math and games for kindergarten and 2nd grade, read aloud, and as hard as each child is ready for.',
  built:
    'It makes up its questions as you go. Tests make over 180,000 of them and work out every answer a second way.',
  stack: ['JavaScript', 'No dependencies'],
  frames: [
    {
      src: acornWorlds,
      name: 'Two worlds',
      says: 'The start screen. A squirrel named Acorn is in a meadow for kindergarten, and a cat in a space suit named Comet is on a planet for 2nd grade.',
    },
    {
      src: acornMeadow,
      name: 'Kindergarten',
      says: 'Acorn’s meadow, with buttons for numbers, letters and words, games, a movie quiz, a story maker and the meadow.',
    },
    {
      src: acornQuestion,
      name: 'A question',
      says: 'A question: how many crabs? There are five crabs, and the answers to choose from are 2, 6 and 5.',
    },
  ],
};

/** In the order of the home page: wide, narrow, narrow, wide. */
export const openProjects = [sunlap, stormbell, news, learning];
