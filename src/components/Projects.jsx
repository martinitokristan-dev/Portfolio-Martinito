import { useEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion } from 'motion/react';
import { FaExpand, FaExternalLinkAlt } from 'react-icons/fa';
import Brackets from './Brackets';
import ProjectModal from './ProjectModal';
import { PROJECTS } from '../projects';
import SectionTitle from './SectionTitle';
import './Projects.css';

const COUNT = PROJECTS.length;
const SWIPE = 60;
const STAY = 6000; // ms each project is shown before the next slides in

const pictureOf = ({ image, screenshots }, shot = 0) => image ?? screenshots[shot].src;

const slide = {
  enter: (dir) => ({ x: `${dir * 100}%` }),
  center: { x: '0%' },
  exit: (dir) => ({ x: `${dir * -35}%`, opacity: 0.2 }),
};

const Projects = () => {
  const [{ current, dir, auto }, setView] = useState({ current: 0, dir: 1, auto: false });
  const [shot, setShot] = useState(0);
  const [viewing, setViewing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const showRef = useRef(null);
  const stripRef = useRef(null);
  const dragged = useRef(false);
  const drag = useMotionValue(0);
  const inView = useInView(showRef, { amount: 0.4 });
  const reduced = useReducedMotion();
  const playing = inView && !hovered && !focused && !viewing;

  const project = PROJECTS[current];
  const { id, title, name = title, description, tech, link, screenshots } = project;
  const picture = pictureOf(project, shot);

  const go = (to, options = {}) => {
    if (to === current) return;
    setShot(0);
    setFocused(false);
    setView({ current: (to + COUNT) % COUNT, dir: to > current ? 1 : -1, auto: Boolean(options.auto) });
  };

  // On phones the strip scrolls sideways; keep the current frame in sight.
  useEffect(() => {
    const strip = stripRef.current;
    const cell = strip.children[current];
    strip.scrollTo({ left: cell.offsetLeft - (strip.clientWidth - cell.clientWidth) / 2, behavior: 'smooth' });
  }, [current]);

  const image = <img src={picture} alt="" draggable="false" />;

  return (
    <section
      id="projects"
      className="projects scene"
      onKeyDown={(e) => {
        if (viewing) return;
        if (e.key === 'ArrowRight') go(current + 1);
        if (e.key === 'ArrowLeft') go(current - 1);
      }}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={id}
          className="projects-backdrop"
          src={pictureOf(project)}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.75 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4 }}
        />
      </AnimatePresence>

      <div
        ref={showRef}
        className="projects-show"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
      >
        <SectionTitle>Projects</SectionTitle>

        <div className="screen">
          <motion.div
            className="screen-window"
            onPointerDownCapture={() => { dragged.current = false; }}
            onPan={(_, { offset }) => {
              if (Math.abs(offset.x) > 6) dragged.current = true;
              drag.set(offset.x * 0.4);
            }}
            onPanEnd={(_, { offset, velocity }) => {
              const throwX = offset.x + velocity.x * 0.15;
              if (throwX < -SWIPE) go(current + 1);
              else if (throwX > SWIPE) go(current - 1);
              animate(drag, 0, { type: 'spring', stiffness: 260, damping: 30 });
            }}
            // A drag that ends on the picture should not also open it.
            onClickCapture={(e) => {
              if (!dragged.current) return;
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <motion.div className="screen-track" style={{ x: drag }}>
              <AnimatePresence initial={false} custom={dir}>
                <motion.div
                  key={picture}
                  className="screen-slide"
                  custom={dir}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: auto ? 1.3 : 0.6, ease: [0.45, 0, 0.15, 1] }}
                >
                  {link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer" draggable="false" aria-label={`Open ${title}`}>
                      {image}
                    </a>
                  ) : (
                    <button type="button" onClick={() => setViewing(true)} aria-label={`Enlarge ${title} screenshot`}>
                      {image}
                      <span className="screen-expand"><FaExpand aria-hidden="true" /></span>
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
          <Brackets />
        </div>

        <div className="caption">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={id}
              className="caption-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: auto ? 0.45 : 0.18 }}
            >
              <div>
                <h3>{title}</h3>
                <p className="tech-list">{tech.join(', ')}</p>
              </div>
              <p>{description}</p>
              {link && (
                <a className="button primary" href={link} target="_blank" rel="noopener noreferrer">
                  Open {name} <FaExternalLinkAlt aria-hidden="true" size={13} />
                </a>
              )}
              {screenshots && (
                <div className="shots" role="group" aria-label={`${title} screenshots`}>
                  {screenshots.map(({ label }, i) => (
                    <button key={label} type="button" className="shot" aria-pressed={i === shot} onClick={() => setShot(i)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="strip" ref={stripRef} role="group" aria-label="All projects">
          {PROJECTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className="cell"
              aria-current={i === current ? 'true' : undefined}
              onClick={() => go(i)}
            >
              <span className="cell-name">{p.name ?? p.title}</span>
              <span className="cell-picture">
                <span className="cell-crop"><img src={pictureOf(p)} alt="" style={p.thumb} /></span>
                {i === current && <Brackets layoutId="strip-focus" />}
              </span>
              {/* The bar is the timer: when it fills, the next project slides in. */}
              {i === current && !reduced && (
                <span
                  className="cell-timer"
                  style={{ animationDuration: `${STAY}ms`, animationPlayState: playing ? 'running' : 'paused' }}
                  onAnimationEnd={() => go(current + 1, { auto: true })}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {viewing && screenshots && (
        <ProjectModal
          title={title}
          screenshots={screenshots}
          index={shot}
          onChange={setShot}
          onClose={() => setViewing(false)}
        />
      )}
    </section>
  );
};

export default Projects;
