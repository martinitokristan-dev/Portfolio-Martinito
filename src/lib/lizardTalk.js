// Everything the lizard can say. The answers are pre-written: no AI, nothing is sent anywhere.
// Each option goes to another line (`to`), jumps to a section (`href`), or fires the tongue.
const BACK = { label: 'Ask something else', to: 'hello' };

export const TALK = {
  hello: {
    text: 'Ciao! I am Lizanardo Da Vinci, artist, inventor, wall climber. What do you want to know?',
    options: [
      { label: 'What does Kristan build?', to: 'build' },
      { label: 'How do I hire Kristan?', to: 'hire' },
      { label: 'Are you a real robot?', to: 'robot' },
    ],
  },
  build: {
    text: 'Learning games, business systems and web apps. Five projects are live and you can open them right now.',
    options: [{ label: 'Show me the projects', href: '#projects' }, BACK],
  },
  hire: {
    text: 'Send a message with your idea and your email address. Kristan reads it. I am busy painting the Mona Lizard.',
    options: [{ label: 'Open the contact form', href: '#contact' }, BACK],
  },
  robot: {
    text: '100% copper, 0% artificial intelligence. My answers are pre-written, but my aim is a masterpiece.',
    options: [{ label: 'Prove it', tongue: true }, BACK],
  },
};

// The first is said while only its head is out.
export const TEASERS = [
  'Bzzt! Visitor detected!',
  'Ciao! I am Lizanardo Da Vinci. Click me to talk.',
  'Zero bugs on this website. I ate them.',
];
