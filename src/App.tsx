import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Booking } from "./components/Booking";
import { Desk } from "./components/Desk";
import { Chapters } from "./components/Chapters";
import { Hero } from "./components/Hero";
import { LegalPage } from "./components/LegalPage";
import { PriceMenu } from "./components/PriceMenu";
import { ServiceMosaic } from "./components/ServiceMosaic";
import { ServicePage } from "./components/ServicePage";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { StudioSplit } from "./components/StudioSplit";
import { VisitPage } from "./components/VisitPage";
import { WhatsAppBubble } from "./components/WhatsAppBubble";
import { policies } from "./content/legal";
import { findMenuItem, menu } from "./content/menu";
import { brand } from "./content/site";
import { isPolicyId, type PolicyId } from "./domain/routes";

/**
 * Hash routes, no library:
 *   #/services/<category id>  → service template (cuts, color, treatments, wax, makeup)
 *   #/visit                   → visit template
 *   #/visit/<item id>         → visit with that service selected
 *   #/privacy #/terms #/accessibility
 * Any other hash is an anchor on the home page.
 */
type Route =
  | { page: "home" }
  | { page: "service"; id: string }
  | { page: "visit"; itemId: string | null }
  | { page: "policy"; id: PolicyId }
  | { page: "desk" };
type View = { route: Route; target: string | null; seq: number };

function parseRoute(hash: string): Route | null {
  if (hash === "#/desk") return { page: "desk" };
  const visit = /^#\/visit(?:\/([a-z0-9-]+))?$/.exec(hash);
  if (visit) {
    const itemId = visit[1];
    return { page: "visit", itemId: itemId && findMenuItem(itemId) ? itemId : null };
  }
  const policy = /^#\/(privacy|terms|accessibility)$/.exec(hash);
  if (policy && isPolicyId(policy[1])) return { page: "policy", id: policy[1] };
  const match = /^#\/services\/([a-z0-9-]+)$/.exec(hash);
  if (match && menu.some((category) => category.id === match[1])) {
    return { page: "service", id: match[1] };
  }
  return null;
}

function useView(): View {
  const [view, setView] = useState<View>(() => ({
    route: parseRoute(window.location.hash) ?? { page: "home" },
    target: null,
    seq: 0,
  }));
  const current = useRef(view.route);
  current.current = view.route;

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#/") && !parseRoute(hash)) {
      history.replaceState(null, "", `${location.pathname}${location.search}`);
    }

    const onHash = () => {
      const hash = window.location.hash;
      const route = parseRoute(hash);
      if (route) {
        setView((prev) => ({ route, target: null, seq: prev.seq + 1 }));
        return;
      }
      if (hash.startsWith("#/")) {
        history.replaceState(null, "", `${location.pathname}${location.search}`);
        setView((prev) => ({ route: { page: "home" }, target: null, seq: prev.seq + 1 }));
        return;
      }
      if (current.current.page === "home") return;
      const id = decodeURIComponent(hash.slice(1));
      if (id && document.getElementById(id)) return;
      setView((prev) => ({ route: { page: "home" }, target: id || null, seq: prev.seq + 1 }));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return view;
}

export function App() {
  const view = useView();
  const mainRef = useRef<HTMLElement>(null);
  const { route } = view;

  useEffect(() => {
    if (route.page === "service") {
      const category = menu.find((entry) => entry.id === route.id);
      document.title = category ? `Berta — ${category.title}` : brand.title;
      return;
    }
    if (route.page === "visit") {
      const chosen = route.itemId ? findMenuItem(route.itemId) : null;
      document.title = chosen ? `Berta — ${chosen.item.name}` : "Berta — Visit";
      return;
    }
    if (route.page === "policy") {
      document.title = `Berta — ${policies[route.id].label}`;
      return;
    }
    if (route.page === "desk") {
      document.title = "Berta — Desk";
      return;
    }
    document.title = brand.title;
  }, [route]);

  useLayoutEffect(() => {
    if (view.seq === 0) return;
    const target = view.target ? document.getElementById(view.target) : null;
    if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
    if (view.route.page !== "home") mainRef.current?.focus({ preventScroll: true });
  }, [view]);

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" ref={mainRef} tabIndex={-1}>
        {route.page === "desk" ? (
          <Desk />
        ) : route.page === "service" ? (
          <ServicePage categoryId={route.id} key={route.id} />
        ) : route.page === "visit" ? (
          <VisitPage itemId={route.itemId} />
        ) : route.page === "policy" ? (
          <LegalPage id={route.id} key={route.id} />
        ) : (
          <>
            <Hero />
            <StudioSplit />
            <ServiceMosaic />
            <PriceMenu />
            <Chapters />
            <Booking />
          </>
        )}
      </main>
      <SiteFooter />
      {route.page === "desk" ? null : <WhatsAppBubble />}
    </>
  );
}
