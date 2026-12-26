import { LIVE_PROJECTS } from '../projects';
import DotPortrait from './DotPortrait';
import './Hero.css';

const Hero = ({ preview, onPreview, onOpen, theme, onReady }) => {
  const shown = LIVE_PROJECTS.find((p) => p.id === preview);

  return (
    <section id="home" className="hero">
      <div className="hero-text">
        <h1 className="hero-name">Kristan C.<br />Martinito</h1>
        <p className="hero-lead">
          I build learning games, business systems and web apps, from the first idea to a live link.
        </p>

        <div className="hero-actions">
          <a className="button primary" href="#contact">Start a project</a>
          <a className="button" href="#projects">See my work</a>
        </div>

        <div className="hero-work" onMouseLeave={() => onPreview(null)}>
          <p className="hero-work-label">{shown ? shown.title : `${LIVE_PROJECTS.length} projects live right now`}</p>
          <div className="hero-thumbs">
            {LIVE_PROJECTS.map(({ id, title, image, thumb }) => (
              <a
                key={id}
                href="#projects"
                onClick={() => onOpen(id)}
                aria-label={title}
                className={preview === id ? 'hero-thumb active' : 'hero-thumb'}
                onMouseEnter={() => onPreview(id)}
                onFocus={() => onPreview(id)}
                onBlur={() => onPreview(null)}
              >
                <img src={image} alt="" style={thumb} />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="hero-portrait">
        <DotPortrait
          shape={preview ?? 'me'}
          theme={theme}
          onReady={onReady}
          onTouch={() => onPreview(null)}
        />
      </div>
    </section>
  );
};

export default Hero;
