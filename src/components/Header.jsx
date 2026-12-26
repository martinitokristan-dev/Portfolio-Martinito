import { FaMoon, FaSun } from 'react-icons/fa';
import Navigation from './Navigation';
import './Header.css';

const Header = ({ tab, theme, toggleTheme }) => (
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
  </header>
);

export default Header;
