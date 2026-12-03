import { useEffect, useRef, useState } from "react";
import { brand, nav } from "../content/site";
import { isPageHref, visitHref } from "../domain/routes";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const lockedY = useRef(0);
  const pendingHref = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;

    lockedY.current = window.scrollY;
    document.body.classList.add("nav-open");
    document.body.style.top = `-${lockedY.current}px`;

    const covered = document.querySelectorAll<HTMLElement>(
      "main, .site-footer, .whatsapp-bubble, .skip, .wordmark, .book-link",
    );
    covered.forEach((element) => element.setAttribute("inert", ""));

    const nav = document.getElementById("site-nav");
    const toggle = document.querySelector<HTMLButtonElement>(".nav-toggle");
    nav?.querySelector<HTMLAnchorElement>("a")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !nav || !toggle) return;
      const items = [toggle, ...nav.querySelectorAll<HTMLElement>("a")];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      covered.forEach((element) => element.removeAttribute("inert"));
      const href = pendingHref.current;
      const y = lockedY.current;
      pendingHref.current = null;
      document.body.classList.remove("nav-open");
      document.body.style.top = "";

      requestAnimationFrame(() => {
        if (!href) {
          window.scrollTo(0, y);
          toggle?.focus();
          return;
        }
        if (isPageHref(href)) {
          window.location.hash = href;
          return;
        }
        const target = document.querySelector(href);
        if (!target) {
          window.location.hash = href;
          return;
        }
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        history.pushState(null, "", href);
      });
    };
  }, [open]);

  function follow(href: string) {
    pendingHref.current = href;
    setOpen(false);
  }

  return (
    <header className="site-header">
      <div className="site-header__bar">
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="nav-toggle__lines" aria-hidden="true" />
          <span className="visually-hidden">{open ? "Close menu" : "Open menu"}</span>
        </button>

        <a className="wordmark" href="#top">
          <span className="wordmark__mark">{brand.mark}</span>
          <span className="wordmark__meta">{brand.kicker}</span>
        </a>

        <a className="book-link" href={visitHref}>
          Book
        </a>
      </div>

      <button
        className="nav-backdrop"
        type="button"
        tabIndex={-1}
        aria-hidden={open ? undefined : true}
        aria-label="Close menu"
        onClick={() => setOpen(false)}
      />

      <nav id="site-nav" className={open ? "site-nav is-open" : "site-nav"} aria-label="Primary">
        <p className="site-nav__label">Menu</p>
        <ul className="site-nav__list">
          {nav.map((item) => (
            <li key={item.href}>
              <a
                className="site-nav__link"
                href={item.href}
                onClick={(event) => {
                  event.preventDefault();
                  follow(item.href);
                }}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
