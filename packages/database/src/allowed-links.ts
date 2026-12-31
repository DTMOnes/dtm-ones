/**
 * Sites whose links Contact Test messages may carry. A site's subdomains count too
 * (m.youtube.com, docs.google.com, basketball.eurobasket.com). To allow another site,
 * add its domain here and its name to LINK_ERRORS in the landing.
 */
export const ALLOWED_DOMAINS = [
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

export function isAllowedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^www\./, "");
  return ALLOWED_DOMAINS.some((d) => h === d || h.endsWith(`.${d}`));
}

export type TextPart = { text: string; href?: string };

// Only what starts with http://, https:// or www. turns into a link.
const CLICKABLE = /(?:https?:\/\/|www\.)[^\s<>"]+/gi;
// Punctuation that ends a sentence, not the link.
const TRAILING = /[.,;:!?)\]}'"]+$/;

/** Message text cut into plain text and links that are safe to open. */
export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(CLICKABLE)) {
    const raw = match[0].replace(TRAILING, "");
    const start = match.index;
    let url: URL | null = null;
    try {
      url = new URL(/^www\./i.test(raw) ? `https://${raw}` : raw);
    } catch {}
    if (
      !url ||
      !/^https?:$/.test(url.protocol) ||
      !isAllowedHost(url.hostname)
    ) {
      continue;
    }
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: raw, href: url.href });
    last = start + raw.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
