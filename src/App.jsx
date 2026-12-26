import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';
import TechStack from './components/TechStack';
import AboutStack from './components/AboutStack';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { PROJECTS } from './projects';
import { useActiveTab } from './hooks/useActiveTab';
import './App.css';

// The opening: portrait, three projects, portrait. Times are ms after it is ready.
const REEL = [
  [1500, 'vocab-quest'],
  [2700, 'tala-salitaan'],
  [3900, 'tap2read'],
  [5500, null],
];

function App() {
  const reduced = useReducedMotion();
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState(null);
  const [project, setProject] = useState(0);
  const [reelDone, setReelDone] = useState(false);
  const tab = useActiveTab();
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch { /* storage blocked: theme lasts for this visit */ }
  }, [theme]);

  // The sections don't exist yet when the browser first looks for the #hash.
  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, []);

  const atTop = tab === 'home';

  useEffect(() => {
    if (!ready || reelDone || reduced || !atTop) return undefined;
    const timers = REEL.map(([at, id]) => setTimeout(() => {
      setPreview(id);
      if (!id) setReelDone(true);
    }, at));
    return () => timers.forEach(clearTimeout);
  }, [ready, reelDone, reduced, atTop]);

  // The visitor taking over always ends the opening.
  const choose = (id) => {
    setReelDone(true);
    setPreview(id);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Header
        tab={tab}
        theme={theme}
        toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <main className="sections">
        <Hero
          preview={atTop ? preview : null}
          onPreview={choose}
          onOpen={(id) => setProject(PROJECTS.findIndex((p) => p.id === id))}
          theme={theme}
          onReady={onReady}
        />
        <Projects current={project} onChange={setProject} />
        <TechStack />
        <AboutStack />
        <Contact />
      </main>
      <Footer />
    </MotionConfig>
  );
}

export default App;
