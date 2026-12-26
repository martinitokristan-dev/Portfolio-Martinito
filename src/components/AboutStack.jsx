import { FaMapMarkerAlt } from 'react-icons/fa';
import Experience from './Experience';
import './AboutStack.css';

const AboutStack = () => (
  <section id="about">
    <h2 className="view-title">About</h2>
    <div className="about-columns">
      <div>
        <div className="about-text">
          <p>
            I am a 4th-year Bachelor of Science in Information Technology student at Father
            Saturnino Urios University (FSUU), now in my last semester. I am starting my
            internship at FSUU, where I am building an inventory system.
          </p>
          <p>
            I believe in learning slowly but surely, making consistent progress with each project I
            build. I enjoy solving real-world problems through technology and turning creative ideas
            into working applications.
          </p>
          <p>
            I also take on projects, so if you have an idea, send me a message.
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
