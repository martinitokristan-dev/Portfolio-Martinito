import vocabQuest from './assets/work/vocab-quest.webp';
import talaSalitaan from './assets/work/tala-salitaan.webp';
import tap2read from './assets/work/tap2read.webp';
import ztgPos from './assets/work/ztg-pos.webp';
import elefam from './assets/work/elefam.webp';
import hrmsSs from './assets/hrms-ss.jpg';
import hrmsSales from './assets/hrms-sales.jpg';
import hrmsInvent from './assets/hrms-invent.jpg';
import hrmsDashb from './assets/hrms-dashb.jpg';

// `crop` is the part of the 1440 x 810 screenshot the dot display recreates.
// `name` is a shorter title for buttons.
// `thumb` zooms the small preview in on plain screens.
const crop = (x, y, width) => [x / 1440, y / 810, width / 1440, (width * 1.25) / 810];

export const PROJECTS = [
  {
    id: 'vocab-quest',
    title: 'Vocab Quest',
    image: vocabQuest,
    crop: crop(500, 20, 440),
    description: 'A classroom vocabulary game for the DepEd Prosperidad district. Pupils join with their teacher’s room PIN, pick a character, cross a kingdom map by answering questions, and race up the class leaderboard.',
    tech: ['React', 'Web Audio'],
    link: 'https://voc-game.pages.dev/',
  },
  {
    id: 'tala-salitaan',
    title: 'Tala-Salitaan',
    image: talaSalitaan,
    crop: crop(570, 203, 300),
    description: 'A Filipino vocabulary game with a retro platformer look, from the coins and brick blocks to the pixel lettering. It installs to a phone like a regular app.',
    tech: ['React', 'Progressive web app'],
    link: 'https://tala-salitaan.pages.dev/',
  },
  {
    id: 'tap2read',
    title: 'Tap2Read',
    image: tap2read,
    crop: crop(440, 85, 580),
    description: 'A reading site for Grade 2 pupils, with sight word flashcards, short stories, video lessons and activities. Teachers manage it through their own portal.',
    tech: ['Next.js'],
    link: 'https://tap2read.vercel.app/',
  },
  {
    id: 'ztg-pos',
    title: 'ZTG Heavy Equipment Parts',
    name: 'ZTG POS',
    image: ztgPos,
    crop: crop(655, 178, 130),
    thumb: { transform: 'scale(2.6)', transformOrigin: '50% 32%' },
    description: 'A point of sale and inventory system for a parts business. It covers checkout, restocking, reservations with deposits, sales reports, staff roles and a full activity log, with live updates between screens.',
    tech: ['React', 'Laravel', 'Pusher'],
    link: 'https://pos-hep.pages.dev/login',
  },
  {
    id: 'elefam',
    title: 'EleFam',
    image: elefam,
    crop: crop(694, 121, 52),
    thumb: { transform: 'scale(3.4)', transformOrigin: '50% 12%' },
    description: 'A household money tracker that keeps salary, wallets, transfers, expenses, debts and upcoming payments in one place. Its notes can pull the text out of a photo.',
    tech: ['React', 'Progressive web app'],
    link: 'https://elefam.vercel.app/',
  },
  {
    id: 'hrms',
    title: 'HRMS',
    description: 'A retail management system for hardware stores. It syncs in real time over WebSockets, caches with Redis, and maps delivery routes with Leaflet and OSRM.',
    tech: ['React', 'Laravel 8.2', 'MySQL', 'ShadCN UI', 'Redis'],
    // The site at https://hrmsweb.app/ was offline in December 2026. Add `link` back once it is up.
    screenshots: [
      { src: hrmsSs, label: 'Overview' },
      { src: hrmsDashb, label: 'Dashboard' },
      { src: hrmsInvent, label: 'Inventory' },
      { src: hrmsSales, label: 'Sales' },
    ],
  },
];

export const LIVE_PROJECTS = PROJECTS.filter((p) => p.link);
