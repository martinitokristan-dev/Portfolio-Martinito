import { motion, useScroll } from 'motion/react';
import { FaMoon, FaSun } from 'react-icons/fa';
import Navigation from './Navigation';
import './Header.css';

const Header = ({ tab, theme, toggleTheme }) => {
  const { scrollYProgress } = useScroll();

  return (
    <header className="header">
      <div className="header-inner">
        <span className="header-name">Kristan C. Martinito</span>
        <Navigation tab={tab} />
        <button
          type="button"
          className="theme-button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <FaSun /> : <FaMoon />}
        </button>
      </div>
      {/* A lens ruler that fills as you move down the page. */}
      <div className="ruler" aria-hidden="true">
        <motion.span className="ruler-fill" style={{ scaleX: scrollYProgress }} />
      </div>
    </header>
  );
};

export default Header;
