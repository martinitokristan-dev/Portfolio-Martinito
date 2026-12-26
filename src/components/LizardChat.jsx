import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { FaTimes } from 'react-icons/fa';
import { TALK } from '../lib/lizardTalk';

const TYPE_SPEED = 24; // ms per letter

// Types a line out letter by letter. Screen readers get the whole line at once.
const Line = ({ text, setTalking }) => {
  const reduced = useReducedMotion();
  const [said, setSaid] = useState(reduced ? text.length : 0);
  const done = said >= text.length;

  useEffect(() => {
    if (done) return undefined;
    const timer = setInterval(() => setSaid((n) => n + 1), TYPE_SPEED);
    setTalking(true);
    return () => {
      clearInterval(timer);
      setTalking(false);
    };
  }, [done, setTalking]);

  return (
    <p className="lizard-line">
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, said)}
        <span className="lizard-unsaid">{text.slice(said)}</span>
      </span>
    </p>
  );
};

const LizardChat = ({ ref, teaser, onOpen, onClose, onTongue, setTalking }) => {
  const [topic, setTopic] = useState('hello');

  useEffect(() => {
    if (teaser) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [teaser, onClose]);

  if (teaser) {
    return (
      <button type="button" className="lizard-bubble teaser" ref={ref} onClick={onOpen}>
        <Line text={teaser} setTalking={setTalking} />
      </button>
    );
  }

  const { text, options } = TALK[topic];
  return (
    <div className="lizard-bubble" ref={ref} role="group" aria-label="Chat with Lizanardo Da Vinci">
      <button type="button" className="lizard-close" onClick={onClose} aria-label="Close chat">
        <FaTimes aria-hidden="true" />
      </button>
      <div aria-live="polite">
        <Line key={topic} text={text} setTalking={setTalking} />
      </div>
      <div className="lizard-options">
        {options.map(({ label, to, href, tongue }) => (href ? (
          <a key={label} href={href} onClick={onClose}>{label}</a>
        ) : (
          <button key={label} type="button" onClick={() => (tongue ? onTongue() : setTopic(to))}>{label}</button>
        )))}
      </div>
    </div>
  );
};

export default LizardChat;
