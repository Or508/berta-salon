import { menu, menuNote } from "../content/menu";
import { categoryPhoto } from "../content/photos";
import { formatPrice, isConsultation } from "../domain/price";
import { serviceHref, visitHref, visitItemHref } from "../domain/routes";

type Props = { categoryId: string };

/** One template for every category in menu.ts. All copy comes from the menu. */
export function ServicePage({ categoryId }: Props) {
  const index = menu.findIndex((category) => category.id === categoryId);
  const category = menu[index];
  if (!category) return null;

  const titleId = `service-${category.id}-title`;

  return (
    <article className={`service service--${category.id}`} aria-labelledby={titleId}>
      <header className="service__head">
        <img className="service__photo" src={categoryPhoto(category.id)} alt="" />
        <div className="service__head-inner">
          <div className="service__lead">
            <p className="service__index">{String(index + 1).padStart(2, "0")}</p>
            <p className="section-kicker">{category.kicker}</p>
            <h1 className="service__title" id={titleId}>
              {category.title}
            </h1>
          </div>
          <p className="service__summary">{category.summary}</p>
        </div>
      </header>

      <div className="service__body">
        <div className="service__card">
          <ul className="menu-group__list">
            {category.items.map((item) => (
              <li className="menu-row" key={item.id}>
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
                <a className="menu-row__book" href={visitItemHref(item.id)}>
                  Book
                  <span className="visually-hidden"> {item.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="service__note">{menuNote}</p>

        <div className="service__next">
          <a className="text-link text-link--back" href="#menu">
            The board
          </a>
          <a className="service__book" href={visitHref}>
            Book
          </a>
        </div>

        <nav className="service-more" aria-label="Services">
          {menu.map((entry) => (
            <a
              key={entry.id}
              href={serviceHref(entry.id)}
              aria-current={entry.id === category.id ? "page" : undefined}
            >
              {entry.title}
            </a>
          ))}
        </nav>
      </div>
    </article>
  );
}
