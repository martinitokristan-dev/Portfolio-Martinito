import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion } from 'motion/react';
import { FaExpand, FaExternalLinkAlt } from 'react-icons/fa';
import ProjectModal from './ProjectModal';
import { PROJECTS } from '../projects';
import './Projects.css';

const COUNT = PROJECTS.length;
const SWIPE = 60;
const STAY = 5000; // ms each project is shown before the next glides in

const GLIDE = { duration: 1.4, ease: [0.45, 0, 0.2, 1] };
const SNAP = { type: 'spring', stiffness: 240, damping: 30 };

// How many places a slide sits from the current one, going the short way round.
const placeOf = (i, current) => {
  const ahead = (i - current + COUNT) % COUNT;
  return ahead > COUNT / 2 ? ahead - COUNT : ahead;
};

const Projects = ({ current, onChange }) => {
  const [shot, setShot] = useState(0);
  const [viewing, setViewing] = useState(false);
  const drag = useMotionValue(0);
  const dragged = useRef(false);
  const project = PROJECTS[current];

  const showRef = useRef(null);
  const inView = useInView(showRef, { amount: 0.4 });
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [gliding, setGliding] = useState(false);
  const playing = inView && !reduced && !hovered && !focused && !viewing;

  // Restarts whenever the project changes, so a swipe always gets its full turn.
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => {
      setShot(0);
      setGliding(true);
      onChange((current + 1) % COUNT);
    }, STAY);
    return () => clearTimeout(timer);
  }, [playing, current, onChange]);

  const go = (i) => {
    setShot(0);
    setGliding(false);
    setFocused(false);
    onChange((i + COUNT) % COUNT);
  };

  const onKeyDown = (e) => {
    if (viewing) return;
    if (e.key === 'ArrowRight') go(current + 1);
    if (e.key === 'ArrowLeft') go(current - 1);
  };

  return (
    <section id="projects" onKeyDown={onKeyDown}>
      <h2 className="view-title">Projects</h2>

      <div
        ref={showRef}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
      >
        <motion.div
          className="slides"
          style={{ x: drag }}
          onPointerDownCapture={() => { dragged.current = false; }}
          onPan={(_, { offset }) => {
            if (Math.abs(offset.x) > 6) dragged.current = true;
            drag.set(offset.x * 0.5);
          }}
          onPanEnd={(_, { offset, velocity }) => {
            const throwX = offset.x + velocity.x * 0.15;
            if (throwX < -SWIPE) go(current + 1);
            else if (throwX > SWIPE) go(current - 1);
            animate(drag, 0, { type: 'spring', stiffness: 260, damping: 30 });
          }}
          // A drag that ends on a slide should not also open it.
          onClickCapture={(e) => {
            if (!dragged.current) return;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {PROJECTS.map(({ id, title, image, screenshots, link }, i) => {
            const place = placeOf(i, current);
            const isCurrent = place === 0;
            const near = Math.abs(place) <= 1;
            const src = image ?? screenshots[isCurrent ? shot : 0].src;
            const picture = <img src={src} alt="" draggable="false" />;
            return (
              <motion.div
                key={id}
                className="slide"
                aria-hidden={!near}
                initial={false}
                animate={{
                  x: `${place * 70}%`,
                  scale: isCurrent ? 1 : 0.78,
                  opacity: isCurrent ? 1 : near ? 0.45 : 0,
                }}
                transition={gliding ? GLIDE : SNAP}
                style={{ zIndex: 3 - Math.abs(place), pointerEvents: near ? 'auto' : 'none' }}
              >
                {isCurrent && link && (
                  <a href={link} target="_blank" rel="noopener noreferrer" draggable="false" aria-label={`Open ${title}`}>
                    {picture}
                  </a>
                )}
                {isCurrent && !link && (
                  <button type="button" onClick={() => setViewing(true)} aria-label={`Enlarge ${title} screenshot`}>
                    {picture}
                    <span className="slide-expand"><FaExpand aria-hidden="true" /></span>
                  </button>
                )}
                {!isCurrent && (
                  <button type="button" onClick={() => go(i)} tabIndex={near ? 0 : -1} aria-label={`Show ${title}`}>
                    {picture}
                  </button>
                )}
              </motion.div>
            );
          })}
        </motion.div>

        <div className="slide-info">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={project.id}
              className="slide-info-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: gliding ? 0.5 : 0.15 }}
            >
              <div>
                <h3>{project.title}</h3>
                <p className="tech-list">{project.tech.join(', ')}</p>
              </div>
              <div>
                <p className="project-text">{project.description}</p>
                {project.link && (
                  <a className="button primary" href={project.link} target="_blank" rel="noopener noreferrer">
                    Open {project.name ?? project.title} <FaExternalLinkAlt aria-hidden="true" size={13} />
                  </a>
                )}
                {project.screenshots && (
                  <div className="shots" role="group" aria-label={`${project.title} screenshots`}>
                    {project.screenshots.map(({ label }, i) => (
                      <button
                        key={label}
                        type="button"
                        className="shot"
                        aria-pressed={i === shot}
                        onClick={() => setShot(i)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {viewing && project.screenshots && (
        <ProjectModal
          title={project.title}
          screenshots={project.screenshots}
          index={shot}
          onChange={setShot}
          onClose={() => setViewing(false)}
        />
      )}
    </section>
  );
};

export default Projects;
