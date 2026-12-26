import { motion } from 'motion/react';
import { TABS } from '../tabs';
import './Navigation.css';

const Navigation = ({ tab }) => (
  <nav className="tabs" aria-label="Sections">
    {TABS.map(({ id, label, Icon }) => (
      <a key={id} href={`#${id}`} className="tab" aria-current={tab === id ? 'true' : undefined}>
        {tab === id && (
          <motion.span
            layoutId="tab-indicator"
            className="tab-indicator"
            style={{ borderRadius: 999 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          />
        )}
        <Icon className="tab-icon" aria-hidden="true" />
        <span className="tab-label">{label}</span>
      </a>
    ))}
  </nav>
);

export default Navigation;
