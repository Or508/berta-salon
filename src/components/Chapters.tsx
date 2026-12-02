import { chapters } from "../content/site";

export function Chapters() {
  return (
    <section className="chapters" id="visit" aria-labelledby="chapters-title">
      <h2 className="visually-hidden" id="chapters-title">
        How the prices work
      </h2>
      <ol className="chapters__list">
        {chapters.map((chapter) => (
          <li className="chapter" key={chapter.index}>
            <span className="chapter__index">{chapter.index}</span>
            <h3 className="chapter__title">{chapter.title}</h3>
            <p className="chapter__text">{chapter.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
