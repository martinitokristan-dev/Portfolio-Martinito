import { FaMapMarkerAlt } from 'react-icons/fa';
import Experience from './Experience';
import SectionTitle from './SectionTitle';
import './AboutStack.css';

const AboutStack = () => (
  <section id="about">
    <SectionTitle>About</SectionTitle>
    <div className="about-columns">
      <div>
        <div className="about-text">
          <p>
            I&apos;m a 4th-year BS Information Technology student at Father Saturnino Urios
            University (FSUU), now in my last semester. For my internship, I&apos;m building an
            inventory system with my classmates.
          </p>
          <p>
            I believe in learning slowly but surely. Every project teaches me something I can use
            in the next one, and I like turning a real problem into an app people can open and use.
          </p>
          <p>
            I also take on projects, whether it&apos;s a simple website or a web-based game. If you
            have an idea, send me a message.
          </p>
        </div>
        <p className="about-place">
          <FaMapMarkerAlt aria-hidden="true" /> Butuan City, Agusan Del Norte
        </p>
      </div>
      <Experience />
    </div>
  </section>
);

export default AboutStack;
