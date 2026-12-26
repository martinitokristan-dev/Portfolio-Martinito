// One loop for everything that moves with the scroll. Each item has a goal between 0 and 1,
// and a spring glides its value there. The loop sleeps when nothing moves.
const STIFF = 13; // spring speed: higher follows the finger more closely

export const clamp = (v) => Math.min(1, Math.max(0, v));

const items = new Set();
let frame = 0;
let last = 0;

const tick = (now) => {
  frame = 0;
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  let moving = false;
  items.forEach((t) => {
    const goal = t.goalOf(t);
    if (!t.visible) {
      // Nobody sees it: be ready at once and cost nothing.
      t.value = goal;
      t.speed = 0;
    } else {
      // Critically damped spring, solved exactly so it never overshoots or shakes.
      const off = t.value - goal;
      const pull = (t.speed + STIFF * off) * dt;
      const fade = Math.exp(-STIFF * dt);
      t.value = goal + (off + pull) * fade;
      t.speed = (t.speed - STIFF * pull) * fade;
      if (Math.abs(t.value - goal) < 0.0015 && Math.abs(t.speed) < 0.02) {
        t.value = goal;
        t.speed = 0;
      } else moving = true;
    }
    t.draw(t);
  });
  if (moving) wake();
};

function wake() {
  if (frame) return;
  // After a pause, count from now and not from the last movement.
  if (performance.now() - last > 60) last = performance.now() - 8;
  frame = requestAnimationFrame(tick);
}

const remeasure = () => {
  items.forEach((t) => t.measure(t));
  wake();
};

let unwatch = null;
const watch = () => {
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', remeasure);
  const size = new ResizeObserver(remeasure);
  size.observe(document.body);
  const theme = new MutationObserver(remeasure);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  unwatch = () => {
    window.removeEventListener('scroll', wake);
    window.removeEventListener('resize', remeasure);
    size.disconnect();
    theme.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
  };
};

/** Starts moving an item once the fonts are in. Returns a function that stops it. */
export const follow = (item) => {
  let gone = false;
  document.fonts.ready.then(() => {
    if (gone) return;
    item.measure(item);
    items.add(item);
    if (!unwatch) watch();
    wake();
  });
  return () => {
    gone = true;
    items.delete(item);
    if (items.size === 0 && unwatch) {
      unwatch();
      unwatch = null;
    }
  };
};
