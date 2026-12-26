import { clamp, follow } from './scrollSpring';

// Text glides up softly as it scrolls in and fades as it slips under the header.
// Buttons, pictures and the form are left alone, so they are always ready to use.
const TEXT = [
  '.hero-lead', '.caption', '.stack-group h3', '.stack-group li', '.about-text p', '.about-place', '.job > *', '.contact-lead',
].join();
const RISE = 24; // px

const measure = (t) => {
  const box = t.host.getBoundingClientRect();
  // The caption passes the effect on to its text and does not move itself.
  const lifted = t.passesOn ? 0 : t.lift;
  t.pageTop = box.top - lifted + window.scrollY;
  t.h = box.height;
  t.header = document.querySelector('.header').offsetHeight;
  // On touch screens the menu floats at the bottom, so text comes in above it.
  const menu = document.querySelector('.tabs').getBoundingClientRect().top;
  t.floor = menu > window.innerHeight / 2 ? menu : window.innerHeight;
};

const goalOf = (t) => {
  const top = t.pageTop - window.scrollY;
  const bottom = top + t.h;
  t.visible = top < window.innerHeight + RISE && bottom > 0;
  t.leaving = top < window.innerHeight / 2;
  if (t.leaving) return clamp((bottom - t.header - 4) / Math.min(t.h + 20, 80));
  return t.first ? 1 : clamp((t.floor - top) / (window.innerHeight * 0.15));
};

const draw = (t) => {
  if (t.drawn === t.value) return;
  t.drawn = t.value;
  t.lift = t.leaving ? 0 : (1 - t.value) * RISE;
  t.host.style.setProperty('--soft', t.value.toFixed(3));
  t.host.style.setProperty('--lift', `${t.lift.toFixed(2)}px`);
};

export const softFade = () => {
  const stops = [...document.querySelectorAll(TEXT)].map((host) => {
    const first = host.matches('.hero-lead');
    const passesOn = host.matches('.caption');
    host.dataset.soft = passesOn ? 'inside' : 'self';
    const stop = follow({ host, first, passesOn, measure, goalOf, draw, value: first ? 1 : 0, speed: 0, lift: 0, drawn: null });
    return () => {
      stop();
      delete host.dataset.soft;
      host.style.removeProperty('--soft');
      host.style.removeProperty('--lift');
    };
  });
  return () => stops.forEach((stop) => stop());
};
