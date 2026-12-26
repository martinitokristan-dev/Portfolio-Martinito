import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { morphTitle } from '../lib/morphTitle';
import './SectionTitle.css';

// Comes together as it scrolls in and drifts apart as it reaches the top.
const SectionTitle = ({ children }) => {
  const calm = useReducedMotion();
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (calm) return undefined;
    return morphTitle(hostRef.current, canvasRef.current, [children]);
  }, [calm, children]);

  return (
    <h2 ref={hostRef} className="view-title">
      <span className="morph-text">{children}</span>
      <canvas ref={canvasRef} className="morph-canvas" aria-hidden="true" />
    </h2>
  );
};

export default SectionTitle;
