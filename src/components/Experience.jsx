import './Experience.css';

const experiences = [
  {
    role: 'Intern, Inventory System',
    company: 'Father Saturnino Urios University',
    date: 'Final semester',
    description: 'Starting my internship at FSUU, where I am building an inventory system for the university.',
    tags: [],
  },
  {
    role: 'Frontend Developer',
    company: 'Portfolio Project',
    date: '2023 - 2025',
    description: 'Building modern and responsive web applications using React, NextJS, and ShadCN UI. Focused on creating seamless user experiences and high-performance interfaces.',
    tags: ['React', 'NextJS', 'ShadCN UI', 'Tailwind'],
  },
  {
    role: 'Full Stack Developer',
    company: 'Web Solutions',
    date: '2023 - 2025',
    description: 'Developing robust full-stack applications with a focus on database management and real-time features using Supabase, PostgreSQL, and TiDB.',
    tags: ['NextJS', 'Supabase', 'PostgreSQL', 'TiDB'],
  },
  {
    role: 'Web Developer',
    company: 'Learning & Building',
    date: '2023 - 2025',
    description: 'Implementing modern web standards and exploring the latest technologies in the React ecosystem to deliver scalable and maintainable codebases.',
    tags: ['React', 'JavaScript', 'ShadCN UI', 'Git'],
  },
];

const Experience = () => (
    <ul className="jobs">
      {experiences.map((job) => (
        <li key={job.role} className="job">
          <h3>{job.role}</h3>
          <p className="job-meta">
            <span>{job.company}</span>
            <span>{job.date}</span>
          </p>
          <p className="job-text">{job.description}</p>
          {job.tags.length > 0 && <p className="tech-list">{job.tags.join(', ')}</p>}
        </li>
      ))}
    </ul>
);

export default Experience;
