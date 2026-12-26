import { FaReact, FaNodeJs, FaGithub, FaDatabase, FaNetworkWired } from 'react-icons/fa';
import {
  SiTailwindcss, SiTypescript, SiNextdotjs, SiSupabase, SiPostgresql, SiMysql, SiDjango, SiLaravel, SiShadcnui,
} from 'react-icons/si';
import SectionTitle from './SectionTitle';
import './TechStack.css';

const groups = [
  {
    name: 'Frontend',
    items: [
      [SiNextdotjs, 'Next.js'], [FaReact, 'React'], [SiTailwindcss, 'Tailwind'],
      [SiShadcnui, 'ShadCN UI'], [SiTypescript, 'TypeScript'],
    ],
  },
  {
    name: 'Backend and databases',
    items: [
      [SiSupabase, 'Supabase'], [SiPostgresql, 'PostgreSQL'], [SiLaravel, 'Laravel'], [SiMysql, 'MySQL'],
      [FaDatabase, 'TiDB'], [SiDjango, 'Django'], [FaNodeJs, 'Node.js'],
    ],
  },
  {
    name: 'Tools',
    items: [[FaGithub, 'GitHub'], [FaNetworkWired, 'Model Context Protocol']],
  },
];

const TechStack = () => (
  <section id="stack">
    <SectionTitle>Stack</SectionTitle>
    <div className="stack-groups">
      {groups.map(({ name, items }) => (
        <div key={name} className="stack-group">
          <h3>{name}</h3>
          <ul>
            {items.map(([Icon, label]) => (
              <li key={label}><Icon aria-hidden="true" /> {label}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </section>
);

export default TechStack;
