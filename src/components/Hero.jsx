import { useEffect, useRef } from 'react';
import { motion, useMotionTemplate, useReducedMotion, useSpring } from 'motion/react';
import GlitchTitle from './GlitchTitle';
import portrait from '../assets/default.jpg';
import { LIVE_PROJECTS } from '../projects';
import './Hero.css';

const REST = { x: 77, y: 36 };
const SLOW = { stiffness: 22, damping: 14 };

const Hero = () => {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  // The sun behind the portrait: rises on load, then leans towards the pointer.
  const x = useSpring(REST.x, SLOW);
  const y = useSpring(reduced ? REST.y : 125, SLOW);
  const sun = useMotionTemplate`${x}% ${y}%`;

  useEffect(() => {
    y.set(REST.y);
  }, [y]);

  const follow = (e) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const box = ref.current.getBoundingClientRect();
    x.set(REST.x + ((e.clientX - box.left) / box.width - 0.5) * 26);
    y.set(REST.y + ((e.clientY - box.top) / box.height - 0.5) * 30);
  };

  return (
    <section
      id="home"
      ref={ref}
      className="hero scene"
      onPointerMove={follow}
      onPointerLeave={() => {
        x.set(REST.x);
        y.set(REST.y);
      }}
    >
      <motion.div className="hero-scene" style={{ '--sun': sun }}>
        <img className="hero-portrait" src={portrait} alt="Portrait of Kristan C. Martinito" />
      </motion.div>

      <div className="hero-copy">
        <GlitchTitle lines={['Kristan C.', 'Martinito']} />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3, duration: 0.8 }}
        >
          <p className="hero-lead">
            I build learning games, business systems and web apps, from the first idea to a live link.
          </p>
          <div className="hero-actions">
            <a className="button primary" href="#contact">Start a project</a>
            <a className="button" href="#projects">See {LIVE_PROJECTS.length} live projects</a>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
