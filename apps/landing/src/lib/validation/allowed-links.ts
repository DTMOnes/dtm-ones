/**
 * Links people may share in Contact Test messages. A site's subdomains count too
 * (m.youtube.com, docs.google.com, basketball.eurobasket.com). To allow another site,
 * add its domain here and its name to LINK_ERRORS.
 */
const ALLOWED_DOMAINS = [
  "dtmones.com",
  "youtube.com",
  "youtu.be",
  "instagram.com",
  "facebook.com",
  "fb.com",
  "fb.watch",
  "x.com",
  "twitter.com",
  "wa.me",
  "whatsapp.com",
  "google.com",
  "google.com.ar",
  "maps.app.goo.gl",
  "laliganacional.com.ar",
  "cabb.com.ar",
  "argentina.basketball",
  // Eurobasket and its sister sites.
  "eurobasket.com",
  "latinbasket.com",
  "asia-basket.com",
  "afrobasket.com",
  "usbasket.com",
  "australiabasket.com",
];

/** Without http:// or www., "word.word" counts as a link only with a common ending. */
const COMMON_ENDINGS = new Set(
  "com net org info biz io co me ly gl gg tv to cc ws app dev link site online xyz shop store club live news ar es br mx cl uy py pe ve bo ec co us uk de fr it pt ru cn be nl ch eu basketball".split(
    " ",
  ),
);

// Not after a letter, @ or dot, so the domain of an email address isn't read as a link.
const LINK_LIKE =
  /(?<![\w@.-])(https?:\/\/)?((?:[a-z0-9-]+\.)+([a-z]{2,}))(?![\w-])/gi;

/** The first link in the text from a site that isn't allowed, or null. */
export function blockedLink(text: string): string | null {
  for (const [, scheme, rawHost, ending] of text.matchAll(LINK_LIKE)) {
    const host = rawHost.toLowerCase().replace(/^www\./, "");
    const looksLikeLink =
      scheme ||
      rawHost.toLowerCase().startsWith("www.") ||
      COMMON_ENDINGS.has(ending.toLowerCase());
    if (!looksLikeLink) continue;
    if (!ALLOWED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
      return host;
    }
  }
  return null;
}

export const LINK_ERRORS = {
  en: (host: string) =>
    `Links from ${host} can't be sent. You can share links from YouTube, Instagram, Facebook, X, WhatsApp, Google, La Liga Nacional, CABB, Eurobasket sites and dtmones.com. Remove that link to send your message.`,
  es: (host: string) =>
    `No se pueden enviar links de ${host}. Puedes compartir links de YouTube, Instagram, Facebook, X, WhatsApp, Google, La Liga Nacional, CABB, los sitios de Eurobasket y dtmones.com. Quita ese link para enviar tu mensaje.`,
};
