import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { DotField } from '../lib/dotField';
import { LIVE_PROJECTS } from '../projects';
import awake from '../assets/default.jpg';
import asleep from '../assets/profile-split.png';
import covered from '../assets/coverface.png';
import './DotPortrait.css';

// Crops [x, y, w, h] line the three photos up so the head stays put between them.
const FULL = [0, 0, 1, 1];
const HEAD = [0.121, 0.11, 0.764, 0.77];
const PORTRAITS = {
  awake: { src: awake, crop: FULL },
  asleep: { src: asleep, crop: HEAD },
  covered: { src: covered, crop: HEAD },
};
const PICTURES = Object.fromEntries(
  LIVE_PROJECTS.map(({ id, image, crop }) => [id, { src: image, crop }]),
);

const LABELS = {
  me: 'Portrait of Kristan drawn in dots',
  ...Object.fromEntries(LIVE_PROJECTS.map(({ id, title }) => [id, `${title} drawn in dots`])),
};

const DotPortrait = ({ shape, theme, onReady, onTouch }) => {
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [eyesOpen, setEyesOpen] = useState(false);
  const [hiding, setHiding] = useState(false);

  useEffect(() => {
    let alive = true;
    const canvas = canvasRef.current;
    const field = new DotField(canvas, {
      reduced: Boolean(reduced),
      theme: document.documentElement.dataset.theme,
    });
    fieldRef.current = field;
    const skip = () => { /* a missing image only costs its own shape */ };
    field.load(PORTRAITS, 'portrait').catch(skip).then(() => {
      if (!alive) return;
      setReady(true);
      onReady();
      field.load(PICTURES, 'picture').catch(skip);
    });
    const visibility = new IntersectionObserver(([entry]) => field.setPaused(!entry.isIntersecting));
    visibility.observe(canvas);
    return () => {
      alive = false;
      visibility.disconnect();
      field.destroy();
    };
  }, [reduced, onReady]);

  // Wakes up shortly after assembling, and blinks when the lights change.
  useEffect(() => {
    if (!ready) return undefined;
    fieldRef.current.setTheme(theme);
    setEyesOpen(Boolean(reduced));
    const timer = setTimeout(() => setEyesOpen(true), 1000);
    return () => clearTimeout(timer);
  }, [ready, theme, reduced]);

  let face = eyesOpen ? 'awake' : 'asleep';
  if (hiding) face = 'covered';
  const target = shape === 'me' ? face : shape;

  useEffect(() => {
    if (ready) fieldRef.current.show(target);
  }, [ready, target]);

  const track = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    fieldRef.current?.setPointer({
      x: (e.clientX - box.left) / box.width,
      y: (e.clientY - box.top) / box.height,
    });
  };

  return (
    <canvas
      ref={canvasRef}
      className="dot-portrait"
      role="img"
      aria-label={LABELS[shape]}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        setHiding(true);
        onTouch();
      }}
      onPointerMove={(e) => e.pointerType === 'mouse' && track(e)}
      onPointerLeave={(e) => {
        fieldRef.current?.setPointer(null);
        if (e.pointerType === 'mouse') setHiding(false);
      }}
      onClick={(e) => {
        if (e.nativeEvent.pointerType === 'mouse') return;
        setHiding((v) => !v);
        onTouch();
      }}
    />
  );
};

export default DotPortrait;
