import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { morphTitle } from '../lib/morphTitle';
import './SectionTitle.css';
import './GlitchTitle.css';

// Each band is a horizontal cut of the title, overlapping the next a little so no seam shows: [top %, bottom %, starting offset in em].
const BANDS = [
  [0, 14, -1.6], [14, 27, 2.4], [27, 41, -0.7], [41, 55, 1.3],
  [55, 68, -2.8], [68, 84, 0.9], [84, 100, -1.2],
];
// Loose blocks that flash while it assembles: [left %, top %, width em, height em].
const BLOCKS = [[8, 6, 0.9, 0.22], [46, 30, 0.5, 0.3], [72, 8, 1.1, 0.16], [26, 66, 0.7, 0.18], [88, 58, 0.4, 0.34]];

const jump = (steps) => (t) => Math.ceil(t * steps) / steps;

const GlitchTitle = ({ lines }) => {
  const calm = useReducedMotion();
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const words = lines.join('\n');

  // Once assembled, it drifts apart when the page is scrolled down.
  useEffect(() => {
    if (calm) return undefined;
    return morphTitle(hostRef.current, canvasRef.current, words.split('\n'), { gradient: true, first: true });
  }, [calm, words]);

  const text = lines.map((line) => <span key={line} className="glitch-line">{line}</span>);
  return (
    <h1 ref={hostRef} className="glitch" aria-label={lines.join(' ')}>
      <span className="glitch-size" aria-hidden="true">{text}</span>
      {BANDS.map(([top, bottom, from], i) => (
        <motion.span
          key={top}
          className="glitch-band"
          aria-hidden="true"
          style={{ clipPath: `inset(${top}% -100% ${100 - bottom - 0.7}% -100%)` }}
          initial={{ x: `${from}em`, opacity: 0 }}
          animate={{ x: [`${from}em`, `${from * -0.35}em`, `${from * 0.15}em`, '0em'], opacity: [0, 1, 0.6, 1] }}
          transition={{ duration: 1.1, delay: 0.35 + i * 0.07, ease: jump(4) }}
        >
          {text}
        </motion.span>
      ))}
      {BLOCKS.map(([left, top, width, height], i) => (
        <motion.span
          key={left}
          className="glitch-block"
          aria-hidden="true"
          style={{ left: `${left}%`, top: `${top}%`, width: `${width}em`, height: `${height}em` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0, 1, 0], x: ['0em', '0.4em', '-0.3em', '0.2em', '0em'] }}
          transition={{ duration: 1.2, delay: 0.3 + i * 0.09, ease: 'linear' }}
        />
      ))}
      <canvas ref={canvasRef} className="morph-canvas" aria-hidden="true" />
    </h1>
  );
};

export default GlitchTitle;
