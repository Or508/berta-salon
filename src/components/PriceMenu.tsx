import { menu, menuNote } from "../content/menu";
import { formatPrice, isConsultation } from "../domain/price";
import { serviceHref, visitItemHref } from "../domain/routes";

export function PriceMenu() {
  return (
    <section className="menu" id="menu" aria-labelledby="menu-title">
      <header className="menu__head">
        <p className="section-kicker">Salon price services</p>
        <h2 className="section-title" id="menu-title">
          The board
        </h2>
        <p className="section-lead">{menuNote}</p>
      </header>

      <div className="menu__board">
        {menu.map((category) => (
          <article className="menu-group" id={category.id} key={category.id}>
            <h3 className="menu-group__title">
              <a href={serviceHref(category.id)}>{category.title}</a>
            </h3>
            <ul className="menu-group__list">
              {category.items.map((item) => (
                <li className="menu-row" key={item.id}>
                  <a className="menu-row__open" href={visitItemHref(item.id)}>
                    <span className="visually-hidden">Book {item.name}</span>
                  </a>
                  <span className="menu-row__name">
                    {item.name}
                    {item.detail ? <small className="menu-row__detail">{item.detail}</small> : null}
                  </span>
                  <span
                    className={
                      isConsultation(item.price)
                        ? "menu-row__price menu-row__price--consult"
                        : "menu-row__price"
                    }
                  >
                    {formatPrice(item.price)}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
