import { useEffect, useState } from 'react';
import { TABS } from '../tabs';

// The tab whose section is currently being read.
export function useActiveTab() {
  const [tab, setTab] = useState(TABS[0].id);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.5;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = TABS.filter(({ id }) => document.getElementById(id)?.getBoundingClientRect().top <= line);
      const current = atEnd && window.scrollY > 0 ? TABS.at(-1) : passed.at(-1) ?? TABS[0];
      setTab(current.id);
    };
    const queue = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  return tab;
}
