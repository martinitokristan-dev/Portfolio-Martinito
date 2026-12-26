import { createRenderer } from './dotRenderer';

// A dot-matrix display. Each named shape is a grid of tones; switching shape
// ripples every dot from its current size to its new one.
export const COLS = 84;
export const ROWS = 105;
const COUNT = COLS * ROWS;

const RAMPS = {
  dark: [[53, 48, 92], [143, 120, 226], [203, 186, 255], [255, 178, 134], [255, 226, 205]],
  light: [[203, 197, 226], [150, 128, 222], [91, 63, 209], [58, 40, 140], [23, 20, 46]],
};

// Colour for a tone of 0..1, written into out[at..at+2].
const rampColor = (stops, v, out, at) => {
  const p = v * (stops.length - 1);
  const a = Math.min(Math.floor(p), stops.length - 2);
  for (let k = 0; k < 3; k++) out[at + k] = stops[a][k] + (stops[a + 1][k] - stops[a][k]) * (p - a);
};

const gridContext = () => {
  const c = document.createElement('canvas');
  c.width = COLS;
  c.height = ROWS;
  return c.getContext('2d', { willReadFrequently: true });
};

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Photo -> tones. The white studio backdrop is flood-filled away from the edges.
function samplePhoto(img, [x, y, w, h]) {
  const ctx = gridContext();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x * img.width, y * img.height, w * img.width, h * img.height, 0, 0, COLS, ROWS);
  const { data } = ctx.getImageData(0, 0, COLS, ROWS);
  const isWhite = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 222;
  const outside = new Uint8Array(COUNT);
  const queue = [];
  const visit = (i) => {
    if (!outside[i] && isWhite(i)) {
      outside[i] = 1;
      queue.push(i);
    }
  };
  for (let c = 0; c < COLS; c++) visit(c);
  for (let r = 0; r < ROWS; r++) {
    visit(r * COLS);
    visit(r * COLS + COLS - 1);
  }
  while (queue.length) {
    const i = queue.pop();
    const c = i % COLS;
    if (c > 0) visit(i - 1);
    if (c < COLS - 1) visit(i + 1);
    if (i >= COLS) visit(i - COLS);
    if (i < COUNT - COLS) visit(i + COLS);
  }
  const tones = Float32Array.from({ length: COUNT }, (_, i) =>
    outside[i] ? -1 : (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255);

  // Outline dots are blended with the backdrop, so borrow the darkest neighbour.
  const cleaned = tones.map((tone, i) => {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    if (tone < 0) return tone;
    let edge = false;
    let darkest = tone;
    for (let y = Math.max(r - 1, 0); y <= Math.min(r + 1, ROWS - 1); y++) {
      for (let x = Math.max(c - 1, 0); x <= Math.min(c + 1, COLS - 1); x++) {
        const near = tones[y * COLS + x];
        if (near < 0) edge = true;
        else darkest = Math.min(darkest, near);
      }
    }
    return edge ? darkest : tone;
  });
  return { tones: cleaned, pixels: data };
}

export class DotField {
  constructor(canvas, { reduced = false, theme = 'dark' } = {}) {
    this.canvas = canvas;
    this.render = createRenderer(canvas, () => this.wake());
    this.dots = new Float32Array(COUNT * 6);
    this.reduced = reduced;
    this.theme = theme;
    this.shape = null;
    this.shapes = {};
    this.color = new Float32Array(COUNT * 3);
    this.targetColor = new Float32Array(COUNT * 3);
    this.size = new Float32Array(COUNT);
    this.target = new Float32Array(COUNT);
    this.start = new Float64Array(COUNT);
    this.ox = new Float32Array(COUNT);
    this.oy = new Float32Array(COUNT);
    this.vx = new Float32Array(COUNT);
    this.vy = new Float32Array(COUNT);
    this.jitter = Float32Array.from({ length: COUNT }, Math.random);
    this.pointer = null;
    this.frame = 0;
    if (!reduced) {
      for (let i = 0; i < COUNT; i++) {
        this.ox[i] = (Math.random() - 0.5) * 70;
        this.oy[i] = (Math.random() - 0.5) * 70;
      }
    }
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  // kind 'portrait' is recoloured to match the theme; 'picture' keeps its own colours.
  async load(sources, kind) {
    await Promise.all(Object.entries(sources).map(async ([name, { src, crop }]) => {
      this.shapes[name] = { ...samplePhoto(await loadImage(src), crop), kind };
      if (this.wanted === name) this.show(name);
    }));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    if (!w) return;
    this.cell = (w * dpr) / COLS;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(this.cell * ROWS);
    this.wake();
  }

  setTheme(theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    if (this.shape) this.show(this.shape);
  }

  show(name) {
    this.wanted = name; // shown on arrival if it is still loading
    const shape = this.shapes[name];
    if (!shape) return;
    const quick = this.shapes[this.shape]?.kind === 'portrait' && shape.kind === 'portrait';
    this.shape = name;
    const now = performance.now();
    const dark = this.theme === 'dark';
    for (let i = 0; i < COUNT; i++) {
      const tone = shape.tones[i];
      let v = 0;
      if (shape.kind === 'picture') {
        v = tone < 0 ? 0 : 0.92;
      } else if (tone >= 0) {
        v = dark ? 0.09 + 0.91 * Math.min(Math.max((tone - 0.12) / 0.66, 0), 1) ** 1.35 : 0.12 + 0.88 * (1 - tone) ** 1.1;
      }
      this.target[i] = Math.min(v, 1);
      if (shape.kind === 'picture' && v) {
        for (let k = 0; k < 3; k++) this.targetColor[i * 3 + k] = shape.pixels[i * 4 + k];
      } else {
        rampColor(RAMPS[this.theme], this.target[i], this.targetColor, i * 3);
      }
      if (this.reduced) {
        this.size[i] = this.target[i];
        this.color.set(this.targetColor.subarray(i * 3, i * 3 + 3), i * 3);
      } else if (quick) {
        this.start[i] = now + this.jitter[i] * 90;
      } else {
        const dx = (i % COLS) - COLS / 2;
        const dy = Math.floor(i / COLS) - ROWS / 2;
        const d = Math.hypot(dx, dy);
        this.start[i] = now + d * 5 + this.jitter[i] * 120;
        this.vx[i] += (dx / (d + 1)) * 30 * this.jitter[i];
        this.vy[i] += (dy / (d + 1)) * 30 * this.jitter[i];
      }
    }
    this.wake();
  }

  // Coordinates are 0..1 across the canvas; null when the pointer leaves.
  setPointer(point) {
    if (this.reduced) return;
    this.pointer = point && { x: point.x * COLS, y: point.y * ROWS };
    this.wake();
  }

  wake() {
    if (!this.frame && !this.paused) {
      this.last = performance.now();
      this.frame = requestAnimationFrame((t) => this.tick(t));
    }
  }

  // Off screen there is nothing to animate; it catches up on return.
  setPaused(paused) {
    this.paused = paused;
    if (paused) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    } else {
      this.wake();
    }
  }

  tick(now) {
    this.frame = 0;
    const moving = this.step(now);
    this.draw();
    if (moving) this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  step(now) {
    const dt = Math.min(Math.max((now - this.last) / 1000, 0.001), 0.033);
    this.last = now;
    const ease = 1 - Math.exp(-dt * 11);
    const damping = Math.exp(-dt * 9);
    const p = this.pointer;
    let moving = false;
    for (let i = 0; i < COUNT; i++) {
      const gap = this.target[i] - this.size[i];
      if (Math.abs(gap) > 0.004) {
        moving = true;
        if (now >= this.start[i]) this.size[i] += gap * ease;
      } else {
        this.size[i] = this.target[i];
      }
      for (let k = i * 3; k < i * 3 + 3; k++) {
        const shift = this.targetColor[k] - this.color[k];
        if (Math.abs(shift) > 1) {
          moving = true;
          if (now >= this.start[i]) this.color[k] += shift * ease;
        } else {
          this.color[k] = this.targetColor[k];
        }
      }
      if (p) {
        const dx = (i % COLS) + 0.5 - p.x;
        const dy = Math.floor(i / COLS) + 0.5 - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 64) {
          const d = Math.sqrt(d2) + 0.01;
          const push = (1 - d / 8) * 170 * dt;
          this.vx[i] += (dx / d) * push;
          this.vy[i] += (dy / d) * push;
        }
      }
      if (this.ox[i] || this.oy[i] || this.vx[i] || this.vy[i]) {
        this.vx[i] = (this.vx[i] - this.ox[i] * 60 * dt) * damping;
        this.vy[i] = (this.vy[i] - this.oy[i] * 60 * dt) * damping;
        this.ox[i] += this.vx[i] * dt;
        this.oy[i] += this.vy[i] * dt;
        const energy = Math.abs(this.ox[i]) + Math.abs(this.oy[i]) + Math.abs(this.vx[i]) + Math.abs(this.vy[i]);
        if (energy < 0.02) this.ox[i] = this.oy[i] = this.vx[i] = this.vy[i] = 0;
        else moving = true;
      }
    }
    return moving;
  }

  draw() {
    const { cell, dots, color } = this;
    if (!cell) return;
    for (let i = 0; i < COUNT; i++) {
      const at = i * 6;
      dots[at] = ((i % COLS) + 0.5 + this.ox[i]) * cell;
      dots[at + 1] = (Math.floor(i / COLS) + 0.5 + this.oy[i]) * cell;
      dots[at + 2] = cell * (0.1 + 0.4 * Math.sqrt(this.size[i]));
      dots[at + 3] = color[i * 3];
      dots[at + 4] = color[i * 3 + 1];
      dots[at + 5] = color[i * 3 + 2];
    }
    this.render(dots);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
  }
}
