import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';
import './ProjectModal.css';

// A native dialog, so Escape and focus trapping come from the browser.
const ProjectModal = ({ title, screenshots, index, onChange, onClose }) => {
  const ref = useRef(null);
  const count = screenshots.length;
  const { src, label } = screenshots[index];
  const move = (by) => onChange((index + by + count) % count);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={`${title} screenshots`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowLeft') move(-1);
      }}
    >
      <motion.div
        className="viewer-body"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      >
        <motion.img
          key={src}
          src={src}
          alt={`${title} ${label} screen`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
        <div className="viewer-bar">
          <span>{label}, {index + 1} of {count}</span>
          <button type="button" onClick={() => move(-1)} aria-label="Previous screenshot"><FaChevronLeft /></button>
          <button type="button" onClick={() => move(1)} aria-label="Next screenshot"><FaChevronRight /></button>
          <button type="button" onClick={onClose} aria-label="Close"><FaTimes /></button>
        </div>
      </motion.div>
    </dialog>
  );
};

export default ProjectModal;
