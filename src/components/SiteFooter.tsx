import { policies } from "../content/legal";
import { menu } from "../content/menu";
import { brand, contact, whatsappHref } from "../content/site";
import { policyHref, serviceHref, visitHref, type PolicyId } from "../domain/routes";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="site-footer__brand">
          <p className="wordmark wordmark--footer">
            <span className="wordmark__mark">{brand.mark}</span>
            <span className="wordmark__meta">{brand.kicker}</span>
          </p>
          <p className="site-footer__note">{brand.description}</p>
        </div>

        <div>
          <p className="site-footer__label">Services</p>
          <ul className="site-footer__list">
            {menu.map((category) => (
              <li key={category.id}>
                <a href={serviceHref(category.id)}>{category.title}</a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="site-footer__label">Visit</p>
          {contact.address || contact.hours || contact.phone ? (
            <ul className="site-footer__list">
              {contact.address ? <li>{contact.address}</li> : null}
              {contact.hours ? <li>{contact.hours}</li> : null}
              {contact.phone ? (
                <li>
                  <a href={`tel:+${contact.whatsapp}`}>{contact.phone}</a>
                </li>
              ) : null}
              <li>
                <a href={whatsappHref()} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          ) : (
            <ul className="site-footer__list">
              <li>
                <a href={visitHref}>Appointments are confirmed by the salon.</a>
              </li>
            </ul>
          )}
        </div>
      </div>
      <div className="site-footer__base">
        <p className="site-footer__legal">
          Berta. Prices from the salon board. A request is not a confirmed appointment.
        </p>
        <nav className="site-footer__policies" aria-label="Policies">
          {(Object.keys(policies) as PolicyId[]).map((id) => (
            <a key={id} href={policyHref(id)}>
              {policies[id].label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
