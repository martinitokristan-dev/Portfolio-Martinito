import { useEffect, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import Header from './components/Header';
import Hero from './components/Hero';
import Lizard from './components/Lizard';
import Projects from './components/Projects';
import TechStack from './components/TechStack';
import AboutStack from './components/AboutStack';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { useActiveTab } from './hooks/useActiveTab';
import { softFade } from './lib/softFade';
import './App.css';

function App() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const tab = useActiveTab();
  const calm = useReducedMotion();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('cinema-theme', theme);
    } catch { /* storage blocked: theme lasts for this visit */ }
  }, [theme]);

  // The sections don't exist yet when the browser first looks for the #hash.
  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, []);

  useEffect(() => (calm ? undefined : softFade()), [calm]);

  return (
    <MotionConfig reducedMotion="user">
      <Header
        tab={tab}
        theme={theme}
        toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <Lizard />
      <main className="sections">
        <Hero />
        <Projects />
        <TechStack />
        <AboutStack />
        <Contact />
      </main>
      <Footer />
    </MotionConfig>
  );
}

export default App;
