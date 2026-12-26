import { clamp, follow } from './scrollSpring';

// Titles that come together as they scroll in and drift apart as they reach the top.
// The scroll position only sets a goal; a spring glides towards it, so a fast flick stays fluid.
// While moving, a title is drawn on one small canvas. At rest the real text is shown.
const COLS = 16;
const ROWS = 5; // per line of text
const SPREAD = 0.55; // how much of the movement is spent on tiles starting one after another
const PAD = 1.3; // em of room round the text for drifting tiles

const smooth = (v) => v * v * (3 - 2 * v);
const noise = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

const measure = (t) => {
  const style = getComputedStyle(t.host);
  const section = t.host.closest('section');
  const top = t.host.getBoundingClientRect().top;
  t.header = document.querySelector('.header').offsetHeight;
  t.size = parseFloat(style.fontSize);
  t.w = t.host.offsetWidth;
  t.h = t.host.offsetHeight;
  t.pageTop = top + window.scrollY;
  // Where the title stands when its menu tab is tapped: it must be whole there.
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const resting = t.pageTop - (section.getBoundingClientRect().top + window.scrollY) + margin;
  t.leaveFrom = Math.min(t.header + t.h * 0.7 + 60, resting - 4);
  t.leaveOver = 70 + t.h * 0.75;

  // Sharper than the screen, because the CSS stretches these titles sideways.
  const scale = Math.min(window.devicePixelRatio || 1, 2) * 1.35;
  t.scale = scale;
  t.pad = t.size * PAD;
  t.canvas.width = Math.ceil((t.w + t.pad * 2) * scale);
  t.canvas.height = Math.ceil((t.h + t.pad * 2) * scale);
  Object.assign(t.canvas.style, {
    left: `${-t.pad}px`, top: `${-t.pad}px`, width: `${t.w + t.pad * 2}px`, height: `${t.h + t.pad * 2}px`,
  });

  // The text once in its own colour and once in ice blue, to cut the tiles from.
  const ice = style.getPropertyValue('--ice').trim();
  const text = style.getPropertyValue('--text').trim();
  const lineHeight = t.h / t.lines.length;
  t.sources = [false, true].map((cold) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(t.w * scale);
    c.height = Math.ceil(t.h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    g.fillStyle = cold ? ice : text;
    if (t.gradient && !cold) {
      // The same slanted gradient as in GlitchTitle.css.
      const a = (100 * Math.PI) / 180;
      const [sx, sy] = [Math.sin(a), -Math.cos(a)];
      const half = (Math.abs(t.w * sx) + Math.abs(t.h * sy)) / 2;
      const fill = g.createLinearGradient(t.w / 2 - sx * half, t.h / 2 - sy * half, t.w / 2 + sx * half, t.h / 2 + sy * half);
      fill.addColorStop(0.45, text);
      fill.addColorStop(1, ice);
      g.fillStyle = fill;
    }
    t.lines.forEach((line, i) => {
      const m = g.measureText(line.toUpperCase());
      // Browsers lay text out on whole pixels; doing the same keeps the swap invisible.
      const ascent = Math.round(m.fontBoundingBoxAscent);
      const box = ascent + Math.round(m.fontBoundingBoxDescent);
      g.fillText(line.toUpperCase(), 0, i * lineHeight + Math.floor((lineHeight - box) / 2) + ascent);
    });
    return c;
  });
  t.drawn = null;
};

// 1 is whole, 0 is apart. Also says which edge of the screen the title is near.
const goalOf = (t) => {
  const top = t.pageTop - window.scrollY;
  const vh = window.innerHeight;
  t.visible = top < vh + t.pad && top + t.h > -t.pad;
  t.leaving = top < vh * 0.5;
  if (t.leaving) return clamp(1 - (t.leaveFrom - top) / t.leaveOver);
  return t.first ? 1 : clamp((vh * 0.99 - top) / (vh * 0.24));
};

const draw = (t) => {
  const { value, leaving, w, h, size, scale, pad } = t;
  const whole = value > 0.998;
  if (whole !== t.whole) {
    t.whole = whole;
    t.host.dataset.morph = whole ? 'whole' : 'moving';
  }
  if (whole || t.drawn === value) return;
  t.drawn = value;
  const g = t.canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, t.canvas.width, t.canvas.height);
  if (value < 0.002) return;
  const rows = ROWS * t.lines.length;
  const tw = w / COLS;
  const th = h / rows;
  for (let i = 0; i < rows * COLS; i++) {
    const col = i % COLS;
    const row = (i - col) / COLS;
    // A soft wave from left to right, with a little chance in it.
    const order = (col / COLS) * 0.55 + noise(i + 1) * 0.45;
    const late = leaving ? 1 - order : order;
    const q = smooth(clamp((value - late * SPREAD) / (1 - SPREAD)));
    if (q > 0.01) {
      const away = 1 - q;
      const x = col * tw + (noise(i + 31) - 0.5) * size * 1.7 * away;
      const drop = (0.25 + noise(i + 67) * 0.75) * size * (leaving ? 1.25 : 1);
      const y = row * th + drop * away;
      const s = 1 - away * 0.45;
      const cx = (pad + x + tw / 2) * scale;
      const cy = (pad + y + th / 2) * scale;
      const [sw, sh] = [tw * scale, th * scale];
      const dw = sw * s;
      const dh = sh * s;
      const cut = [col * sw, row * sh, sw, sh, cx - dw / 2, cy - dh / 2, dw, dh];
      g.globalAlpha = q;
      g.drawImage(t.sources[0], ...cut);
      if (away > 0.02) {
        g.globalAlpha = q * Math.min(1, away * 2.2);
        g.drawImage(t.sources[1], ...cut);
      }
    }
  }
};

/** `first` is for the title at the top of the page, which has no way in from below. */
export const morphTitle = (host, canvas, lines, { gradient = false, first = false } = {}) => {
  const stop = follow({
    host, canvas, lines, gradient, first, measure, goalOf, draw, value: first ? 1 : 0, speed: 0, whole: null, drawn: null,
  });
  return () => {
    stop();
    delete host.dataset.morph;
  };
};
