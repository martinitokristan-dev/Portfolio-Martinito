import { motion } from 'motion/react';
import './Brackets.css';

// Viewfinder corners that mark what is in focus. Give two of them the same
// layoutId and the frame travels between them.
const Brackets = ({ layoutId }) => (
  <motion.span
    layoutId={layoutId}
    className="brackets"
    aria-hidden="true"
    transition={{ type: 'spring', stiffness: 260, damping: 30 }}
  />
);

export default Brackets;
