import { FaFacebook, FaInstagram, FaTwitter, FaGithub } from 'react-icons/fa';
import './Footer.css';

const links = [
  { name: 'GitHub', Icon: FaGithub, href: 'https://github.com/Martinitokristan' },
  { name: 'Facebook', Icon: FaFacebook, href: 'https://www.facebook.com/share/1CrRszR2ka/' },
  { name: 'Instagram', Icon: FaInstagram, href: 'https://www.instagram.com/rizzztan?igsh=Y2I4bzU1b3EyYWpo' },
  { name: 'Twitter', Icon: FaTwitter, href: 'https://x.com/krstn23274845' },
];

const Footer = () => (
  <footer className="footer">
    <p>&copy; {new Date().getFullYear()} Kristan C. Martinito</p>
    <div className="footer-links">
      {links.map(({ name, Icon, href }) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name}>
          <Icon />
        </a>
      ))}
    </div>
  </footer>
);

export default Footer;
