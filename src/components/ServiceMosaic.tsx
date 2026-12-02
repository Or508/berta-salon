import { menu } from "../content/menu";
import { categoryPhoto } from "../content/photos";
import { formatPrice } from "../domain/price";
import { serviceHref } from "../domain/routes";

function startingPrice(categoryId: string): string {
  const category = menu.find((item) => item.id === categoryId);
  if (!category) return "Upon consultation";
  const listed = category.items.find((item) => item.price.kind !== "consultation");
  return listed ? formatPrice(listed.price) : "Upon consultation";
}

export function ServiceMosaic() {
  return (
    <section className="services" id="services" aria-labelledby="services-title">
      <header className="services__head">
        <p className="section-kicker">Services</p>
        <h2 className="section-title" id="services-title">
          Five chairs. One board.
        </h2>
      </header>
      <div className="mosaic">
        {menu.map((category, index) => (
          <a className={`tile tile--${category.id}`} href={serviceHref(category.id)} key={category.id}>
            <img className="tile__photo" src={categoryPhoto(category.id)} alt="" />
            <span className="tile__index">{String(index + 1).padStart(2, "0")}</span>
            <span className="tile__kicker">{category.kicker}</span>
            <span className="tile__title">{category.title}</span>
            <span className="tile__text">{category.summary}</span>
            <span className="tile__price">{startingPrice(category.id)}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
