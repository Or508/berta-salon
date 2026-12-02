import { photos, type PhotoId } from "../content/photos";
import { studio } from "../content/site";

const panelPhoto: Record<(typeof studio)[number]["modifier"], PhotoId> = {
  cut: "cuts",
  color: "color",
};

export function StudioSplit() {
  return (
    <section className="studio" id="studio" aria-label="Studio">
      <figure className="floor">
        <img src={photos.floor} alt="Styling chairs and mirrors along the salon floor." />
      </figure>
      <div className="studio__grid">
        {studio.map((panel) => (
          <article className={`panel panel--${panel.modifier} panel--photo`} key={panel.id}>
            <img className="panel__photo" src={photos[panelPhoto[panel.modifier]]} alt="" />
            <div className="panel__shade" aria-hidden="true" />
            <p className="panel__kicker">{panel.kicker}</p>
            <h2 className="panel__title">{panel.title}</h2>
            <p className="panel__text">{panel.text}</p>
            <a className="text-link" href="#menu">
              See the menu
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
