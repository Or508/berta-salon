import type { ReactNode } from "react";
import { findMenuItem } from "../content/menu";
import { brand, contact } from "../content/site";
import { formatPrice, isConsultation } from "../domain/price";
import { Booking } from "./Booking";

/**
 * Visit template: a title, the existing booking form, and one visit line.
 * Contact details render only once they are set in site.ts — never invented here.
 */
type Props = { itemId: string | null };

export function VisitPage({ itemId }: Props) {
  const chosen = itemId ? findMenuItem(itemId) : null;
  const details: { key: string; node: ReactNode }[] = [];
  if (contact.address) details.push({ key: "address", node: contact.address });
  if (contact.hours) details.push({ key: "hours", node: contact.hours });
  if (contact.phone) {
    details.push({
      key: "phone",
      node: <a href={`tel:+${contact.whatsapp}`}>{contact.phone}</a>,
    });
  }
  if (contact.email) {
    details.push({
      key: "email",
      node: <a href={`mailto:${contact.email}`}>{contact.email}</a>,
    });
  }

  return (
    <>
      <header className="visit-head">
        <p className="eyebrow">{brand.title}</p>
        <h1 className="visit-head__title">Visit</h1>
        {chosen ? (
          <>
            <p className="visit-head__choice">{chosen.item.name}</p>
            {chosen.item.detail ? <p className="visit-head__detail">{chosen.item.detail}</p> : null}
            <p
              className={
                isConsultation(chosen.item.price)
                  ? "visit-head__price visit-head__price--consult"
                  : "visit-head__price"
              }
            >
              {formatPrice(chosen.item.price)}
            </p>
          </>
        ) : null}
      </header>

      <div className="visit-book">
        <Booking
          key={chosen?.item.id ?? "open"}
          sectionId="visit-form"
          initialService={chosen?.item.name ?? ""}
        />
      </div>

      <section className="visit-line" aria-labelledby="visit-line-text">
        <p className="visit-line__text" id="visit-line-text">
          Appointments are confirmed by the salon.
        </p>
        {details.length ? (
          <ul className="visit-line__list">
            {details.map((detail) => (
              <li key={detail.key}>{detail.node}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </>
  );
}
