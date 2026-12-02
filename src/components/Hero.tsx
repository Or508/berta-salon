import { photos } from "../content/photos";
import { hero } from "../content/site";

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <img
        className="hero__photo"
        src={photos.hero}
        alt="A cropped platinum cut, photographed in the studio."
      />
      <div className="hero__shade" aria-hidden="true" />
      <div className="hero__inner">
        <p className="eyebrow">{hero.eyebrow}</p>
        <h1 className="hero__title" id="hero-title">
          {hero.title}
        </h1>
        <span className="hero__rule" aria-hidden="true" />
        <p className="hero__lead">{hero.lead}</p>
      </div>
      <a className="scroll-cue" href="#studio">
        <span className="visually-hidden">Scroll to the studio</span>
        <span className="scroll-cue__chevron" aria-hidden="true" />
      </a>
    </section>
  );
}
