import type { PolicyId } from "../domain/routes";

export type PolicyBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] };

export type PolicySection = {
  heading: string;
  blocks: PolicyBlock[];
};

export type Policy = {
  id: PolicyId;
  label: string;
  kicker: string;
  title: string;
  updated: string;
  lead: string;
  sections: PolicySection[];
};

const updated = "December 2, 2026";

/**
 * Notices for this website only.
 * They describe the published phone, the board, and the booking form.
 * They do not invent an address, hours, or a legal entity that was not supplied.
 */
export const policies: Record<PolicyId, Policy> = {
  privacy: {
    id: "privacy",
    label: "Privacy",
    kicker: "Privacy",
    title: "What this site keeps.",
    updated,
    lead: "This page says what happens to a name and a phone number sent from this website. It is the salon’s own notice. It is not advice from a lawyer.",
    sections: [
      {
        heading: "Who to contact",
        blocks: [
          {
            kind: "p",
            text: "This website is for Berta salon. The contact published on the site is +1 (718) 607-2349, by phone or WhatsApp. No street address or email is published here.",
          },
        ],
      },
      {
        heading: "What you can send",
        blocks: [
          {
            kind: "p",
            text: "The booking form asks for your name, your phone number, a service from the board, an optional preferred time, and an optional note. Do not send medical details, a payment card, or someone else’s information.",
          },
        ],
      },
      {
        heading: "WhatsApp",
        blocks: [
          {
            kind: "p",
            text: "Sending the form prepares a WhatsApp message to +1 (718) 607-2349. The message is delivered only if you send it in WhatsApp. From that moment WhatsApp, a service of Meta, handles the chat under WhatsApp’s own terms. This site cannot delete a message inside WhatsApp for you.",
          },
        ],
      },
      {
        heading: "The salon’s copy",
        blocks: [
          {
            kind: "p",
            text: "When the salon’s own server accepts the form, it keeps a copy of the name, phone number, service, preferred time, and note so the salon can answer the request. The salon’s desk is closed with a password and is not part of the public site. If that server is not available, the form still opens WhatsApp and the site keeps no copy.",
          },
          {
            kind: "p",
            text: "The copy is kept so the salon can respond. It is not sold, not rented, and not used for advertising. You can ask, by phone or WhatsApp, for the salon’s copy to be deleted.",
          },
        ],
      },
      {
        heading: "What the site does not do",
        blocks: [
          {
            kind: "list",
            items: [
              "It does not create an account.",
              "It does not send a newsletter.",
              "It does not set advertising or analytics cookies.",
              "It does not ask you to pay on this page.",
            ],
          },
          {
            kind: "p",
            text: "The computer that hosts the site may keep ordinary connection logs, such as an IP address, the browser, the time, and the page requested. Those logs are for operating the site.",
          },
        ],
      },
      {
        heading: "Children",
        blocks: [
          {
            kind: "p",
            text: "The site is not directed at children under 13. A parent or guardian may request a child’s haircut and should use the adult’s own phone number.",
          },
        ],
      },
      {
        heading: "Changes",
        blocks: [
          {
            kind: "p",
            text: "If this notice changes, the date at the top of the page changes with it.",
          },
        ],
      },
    ],
  },
  terms: {
    id: "terms",
    label: "Terms",
    kicker: "Terms",
    title: "The board, and a request.",
    updated,
    lead: "Using this website means you can read these terms. They describe the prices and the booking form as they work today. They are not a promise that every disagreement is waived, and they are not advice from a lawyer.",
    sections: [
      {
        heading: "The price on the page",
        blocks: [
          {
            kind: "p",
            text: "Prices are the current salon board, in US dollars. Where a handwritten figure replaced a printed one, the page shows the handwritten figure. The salon may correct a mistake on the board or on the page.",
          },
          {
            kind: "list",
            items: [
              "“$50 & up”, and any other “& up” price, starts at that amount. It can be higher. It is not a final quote.",
              "“Upon consultation” means the board left that line open. The page is not estimating it.",
              "Corrective color is shown as a range, $160–$210, and it is still set in consultation.",
              "“Botox” beside collagen treatment is the name written on the board for that hair treatment. It is not a medical injection and it is not a medical claim.",
            ],
          },
        ],
      },
      {
        heading: "A request is not a reserved chair",
        blocks: [
          {
            kind: "p",
            text: "The form, and the WhatsApp message it prepares, ask for a visit. They do not reserve a time. The visit is confirmed only when Berta confirms it. The salon may decline, change, or ask for a different time.",
          },
        ],
      },
      {
        heading: "Using the site",
        blocks: [
          {
            kind: "p",
            text: "You may use the site to read the board and to ask for an appointment. Do not use it to misrepresent the salon, to collect other people’s information, or to interfere with the site.",
          },
          {
            kind: "p",
            text: "Photographs on the site were made for this page. The prices and the service names follow the salon board.",
          },
        ],
      },
      {
        heading: "Other services",
        blocks: [
          {
            kind: "p",
            text: "WhatsApp is a separate service. Once you send a message there, that conversation follows WhatsApp’s terms, not this page.",
          },
        ],
      },
    ],
  },
  accessibility: {
    id: "accessibility",
    label: "Accessibility",
    kicker: "Accessibility",
    title: "Using this site.",
    updated,
    lead: "Berta salon wants this website to be usable with a keyboard, a screen reader, and a phone. The aim is WCAG 2.2 Level AA. This page is a current description of that work, not a formal audit, and it is not advice from a lawyer.",
    sections: [
      {
        heading: "What the pages do",
        blocks: [
          {
            kind: "list",
            items: [
              "A skip link moves past the header to the content.",
              "Pages have a title, one main heading, and labeled form fields.",
              "The menu can be closed with Escape, and the rest of the page is held while it is open.",
              "Errors on the booking form are announced.",
              "Photos that repeat the nearby words are hidden from screen readers. The portrait in the first screen has its own description.",
              "Animation is reduced when the device asks for that.",
            ],
          },
        ],
      },
      {
        heading: "If something blocks you",
        blocks: [
          {
            kind: "p",
            text: "Call or send a WhatsApp message to +1 (718) 607-2349 and say what you were trying to do. The salon will help you with the appointment another way, and the problem on the page can be corrected.",
          },
        ],
      },
    ],
  },
};
