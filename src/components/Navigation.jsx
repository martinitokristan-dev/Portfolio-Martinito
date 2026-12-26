import Brackets from './Brackets';
import { TABS } from '../tabs';
import './Navigation.css';

const Navigation = ({ tab }) => (
  <nav className="tabs" aria-label="Sections">
    {TABS.map(({ id, label, Icon }) => (
      <a key={id} href={`#${id}`} className="tab" aria-current={tab === id ? 'true' : undefined}>
        {tab === id && <Brackets layoutId="tab-focus" />}
        <Icon className="tab-icon" aria-hidden="true" />
        <span className="tab-label">{label}</span>
      </a>
    ))}
  </nav>
);

export default Navigation;
