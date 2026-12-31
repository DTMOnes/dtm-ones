/*
 * Contact Test emails, sent with Resend's HTTP API (no SDK). Callers save to the
 * database first and email second: a failed email never loses a message.
 */

export const EMAIL_FROM = "DTMones <contact@dtmones.com>";
/** dtmones.com has no mailbox, so replies to an email go to the Gmail inbox. */
export const EMAIL_REPLY_TO = "contact.dtmones@gmail.com";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Resend holds the email and sends it at this time. */
  scheduledAt?: Date;
};
export type EmailResult = { sent: true } | { sent: false; reason: string };

/** Chat emails wait 2 minutes, so a burst of messages is one email, not one each. */
export const EMAIL_DELAY_MS = 2 * 60_000;

/**
 * Whether the newest of one side's messages (times oldest first) gets an email. A
 * message opens a 2-minute window when it comes 2 minutes or more after the last one
 * that did; its email goes out when the window ends, and the messages inside the
 * window ride in it. So each side gets at most one chat email every 2 minutes.
 */
export function opensEmailWindow(times: (Date | string)[]): boolean {
  let opener = -Infinity;
  let opened = false;
  for (const time of times) {
    const t = new Date(time).getTime();
    opened = t - opener >= EMAIL_DELAY_MS;
    if (opened) opener = t;
  }
  return opened;
}

/** When the email of a message that opens a window goes out. */
export function emailTimeFor(now = new Date()): Date {
  return new Date(now.getTime() + EMAIL_DELAY_MS);
}

export async function sendEmail(
  apiKey: string | undefined,
  email: Email,
): Promise<EmailResult> {
  if (!apiKey) {
    return {
      sent: false,
      reason:
        "RESEND_API_KEY is not set for this app. Add it in Vercel → Settings → Environment Variables and redeploy.",
    };
  }
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        reply_to: EMAIL_REPLY_TO,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        scheduled_at: email.scheduledAt?.toISOString(),
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    return {
      sent: false,
      reason: `Could not reach Resend, the email service (${error instanceof Error ? error.message : "no answer"}). Try again in a few minutes.`,
    };
  }
  if (response.ok) {
    return { sent: true };
  }
  const body = (await response.json().catch(() => null)) as {
    message?: string;
  } | null;
  return {
    sent: false,
    reason: `Resend refused the email (${response.status}${body?.message ? `: ${body.message}` : ""}).${response.status === 429 ? " The daily or monthly sending limit may be used up; try again later." : ""}`,
  };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const SITE_URL = "https://www.dtmones.com";
/**
 * The home hero's photo, blur and logo, baked into one picture: email apps don't
 * run CSS blur. It loads from the live site, so a new version shows once deployed.
 */
const BANNER_URL = `${SITE_URL}/assets/email/banner.jpg`;
const FONT = "Montserrat,Arial,Helvetica,sans-serif";

/** Photo banner, kicker, two-tone title, red button: the landing's look, in email-safe HTML. */
function layout(params: {
  kicker: string;
  title: [string, string];
  paragraphs: string[];
  button?: { label: string; url: string };
}) {
  const body = params.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.65;color:#3a4a68">${p}</p>`,
    )
    .join("");
  const cta = params.button
    ? `<div style="margin-top:26px"><a href="${escapeHtml(params.button.url)}" style="display:inline-block;background:#e10a1e;color:#ffffff;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;text-decoration:none;padding:15px 24px">${escapeHtml(params.button.label)}</a></div>`
    : "";
  const link = `color:#0369b0;text-decoration:none`;
  return (
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link href="https://fonts.googleapis.com/css2?family=Anton&family=Montserrat:wght@400;700&display=swap" rel="stylesheet"></head><body style="margin:0;padding:0;background:#eef2f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;padding:24px 12px"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff">` +
    `<tr><td style="background:#050b1c;font-size:0;line-height:0"><img src="${BANNER_URL}" width="600" alt="DTMones" style="display:block;width:100%;height:auto;border:0;color:#ffffff;font-family:${FONT};font-size:24px;font-weight:700;line-height:1.4;text-align:center"></td></tr>` +
    `<tr><td style="height:6px;background:#e10a1e;font-size:0;line-height:0">&nbsp;</td></tr>` +
    `<tr><td style="padding:36px"><p style="margin:0 0 12px;font-family:${FONT};font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#0369b0"><span style="display:inline-block;width:28px;height:2px;background:#e10a1e;vertical-align:middle;margin-right:12px"></span>${escapeHtml(params.kicker)}</p>` +
    `<h1 style="margin:0 0 24px;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:0.5px;font-size:44px;line-height:0.98;color:#0a1530">${escapeHtml(params.title[0])}<br><span style="color:#0369b0">${escapeHtml(params.title[1])}</span></h1>${body}${cta}</td></tr>` +
    `<tr><td style="padding:20px 36px 26px;border-top:1px solid #dbe3ee"><p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.6;color:#6b7a95">DTMones · Basketball worldwide · <a href="${SITE_URL}" style="${link}">dtmones.com</a> · Instagram <a href="https://www.instagram.com/dtm.ones" style="${link}">@dtm.ones</a></p></td></tr>` +
    `</table></td></tr></table></body></html>`
  );
}

/** Staff answered: the person reads the reply on their private page. */
export function staffReplyEmail(params: {
  to: string;
  firstName: string;
  url: string;
}): Email {
  const name = escapeHtml(params.firstName);
  return {
    to: params.to,
    subject: "DTMones replied to your message",
    html: layout({
      kicker: "Private conversation",
      title: ["DTMones", "replied"],
      paragraphs: [
        `Hi ${name},`,
        "DTMones replied to your message. Open your private conversation to read it and write back.",
        "Please answer from that page, not by replying to this email. The link is only yours, so don't forward this email.",
      ],
      button: { label: "View and reply", url: params.url },
    }),
    text: `Hi ${params.firstName},\n\nDTMones replied to your message. Open your private conversation to read it and write back:\n${params.url}\n\nPlease answer from that page, not by replying to this email. The link is only yours, so don't forward this email.\n\nDTMones`,
  };
}

/** Sent when the /contact-test-2 form is sent, in the language the person picked. */
export function autoReplyEmail(params: {
  to: string;
  firstName: string;
  url: string;
  language: "en" | "es";
}): Email {
  const t =
    params.language === "es"
      ? {
          subject: "Recibimos tu mensaje",
          kicker: "Conversación privada",
          title: ["Recibimos", "tu mensaje"] as [string, string],
          hi: `Hola ${params.firstName},`,
          thanks:
            "Gracias por escribir a DTMones. Recibimos tu mensaje y te responderemos pronto.",
          how: "Abre este link para leer nuestra respuesta y contestar en dtmones.com, sin necesidad de crear una cuenta. Guárdalo en privado: cualquiera que tenga el link puede leer la conversación.",
          button: "Abrir conversación",
        }
      : {
          subject: "We received your message",
          kicker: "Private conversation",
          title: ["We received", "your message"] as [string, string],
          hi: `Hi ${params.firstName},`,
          thanks:
            "Thanks for writing to DTMones. We received your message and will reply soon.",
          how: "Open this link to read our reply and write back on dtmones.com, with no account needed. Keep it private: anyone with the link can read the conversation.",
          button: "Open conversation",
        };
  return {
    to: params.to,
    subject: t.subject,
    html: layout({
      kicker: t.kicker,
      title: t.title,
      paragraphs: [escapeHtml(t.hi), t.thanks, t.how],
      button: { label: t.button, url: params.url },
    }),
    text: `${t.hi}\n\n${t.thanks}\n\n${t.how}\n${params.url}\n\nDTMones`,
  };
}

export const DASHBOARD_URL = "https://dtm-ones-dashboard-eta.vercel.app";

/** To DTMones when the person answers on their private page. */
export function staffNoticeEmail(params: {
  to: string;
  name: string;
  body: string;
  threadId: string;
}): Email {
  const url = `${DASHBOARD_URL}/contact-test/${params.threadId}`;
  const quote = escapeHtml(params.body).replaceAll("\n", "<br>");
  return {
    to: params.to,
    subject: `New reply from ${params.name} (Contact Test)`,
    html: layout({
      kicker: "Contact Test",
      title: ["New reply", "from the web"],
      paragraphs: [
        `<strong style="color:#0a1530">${escapeHtml(params.name)}</strong> answered in Contact Test:`,
        `<span style="display:block;border-left:3px solid #e10a1e;padding:4px 0 4px 12px;color:#0a1530">${quote}</span>`,
        "If they write more in the next 2 minutes, it's in the dashboard too: it doesn't get its own email.",
        "Reply from the dashboard so they get an email with their private link.",
      ],
      button: { label: "Open in dashboard", url },
    }),
    text: `${params.name} answered in Contact Test:\n\n${params.body}\n\nIf they write more in the next 2 minutes, it's in the dashboard too: it doesn't get its own email.\n\nOpen in dashboard: ${url}`,
  };
}
