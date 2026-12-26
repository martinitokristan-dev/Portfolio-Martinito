import './Experience.css';

const experiences = [
  {
    role: 'Full-Stack Developer Intern',
    company: 'Father Saturnino Urios University',
    date: '2027 - Present',
    description: 'My classmates and I are building an inventory system for the university. I work on both the frontend and the backend, and I’m learning what it takes to build one system as a team.',
    tags: [],
  },
  {
    role: 'Full-Stack Developer, Freelance',
    company: 'Client, personal and school projects',
    date: '2025 - 2026',
    description: 'I took on client projects, from simple static websites to web-based learning games. Agentic coding became a regular part of how I work: AI agents help me build faster, while I plan, review and test what goes live.',
    tags: ['React', 'Next.js', 'Laravel', 'Supabase', 'Agentic coding'],
  },
  {
    role: 'Full-Stack Developer, Solo',
    company: 'Personal and school projects',
    date: '2024 - 2025',
    description: 'This is where I learned the fundamentals. I built every project on my own, from the database to the last button. AI agents assisted me, but I made sure I understood the code before moving on.',
    tags: ['React', 'JavaScript', 'MySQL', 'Git', 'Agentic coding'],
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
