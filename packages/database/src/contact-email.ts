/*
 * Contact Test emails, sent with Resend's HTTP API (no SDK). Callers save to the
 * database first and email second: a failed email never loses a message.
 */

export const EMAIL_FROM = "DTMones <contact@dtmones.com>";
/** dtmones.com has no mailbox, so replies to an email go to the Gmail inbox. */
export const EMAIL_REPLY_TO = "contact.dtmones@gmail.com";

export type Email = { to: string; subject: string; html: string; text: string };
export type EmailResult = { sent: true } | { sent: false; reason: string };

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
        ...email,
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

/** Navy header, white card, red button: the landing's colours, in email-safe HTML. */
function layout(paragraphs: string[], button?: { label: string; url: string }) {
  const body = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#0a1530">${p}</p>`,
    )
    .join("");
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="display:inline-block;background:#e10a1e;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;padding:12px 22px">${escapeHtml(button.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:0;background:#eef1f6"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f6;padding:24px 12px"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Montserrat,Arial,Helvetica,sans-serif"><tr><td style="background:#050b1c;padding:18px 24px;color:#ffffff;font-size:20px;font-weight:800;letter-spacing:0.5px">DTMones</td></tr><tr><td style="background:#ffffff;padding:28px 24px">${body}${cta}</td></tr></table></td></tr></table></body></html>`;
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
    html: layout(
      [
        `Hi ${name},`,
        "DTMones replied to your message. Open your private conversation to read it and write back.",
        "Please answer from that page, not by replying to this email. The link is only yours, so don't forward this email.",
      ],
      { label: "View and reply", url: params.url },
    ),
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
          hi: `Hola ${params.firstName},`,
          thanks:
            "Gracias por escribir a DTMones. Recibimos tu mensaje y te vamos a responder pronto.",
          how: "Abrí este link para leer nuestra respuesta y contestar en dtmones.com, sin necesidad de crear una cuenta. Guardalo en privado: cualquiera que tenga el link puede leer la conversación.",
          button: "Abrir conversación",
        }
      : {
          subject: "We received your message",
          hi: `Hi ${params.firstName},`,
          thanks:
            "Thanks for writing to DTMones. We received your message and will reply soon.",
          how: "Open this link to read our reply and write back on dtmones.com, with no account needed. Keep it private: anyone with the link can read the conversation.",
          button: "Open conversation",
        };
  return {
    to: params.to,
    subject: t.subject,
    html: layout([escapeHtml(t.hi), t.thanks, t.how], {
      label: t.button,
      url: params.url,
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
    html: layout(
      [
        `<strong>${escapeHtml(params.name)}</strong> answered in Contact Test:`,
        `<span style="display:block;border-left:3px solid #e10a1e;padding:4px 0 4px 12px;color:#3a4a68">${quote}</span>`,
        "Reply from the dashboard so they get an email with their private link.",
      ],
      { label: "Open in dashboard", url },
    ),
    text: `${params.name} answered in Contact Test:\n\n${params.body}\n\nOpen in dashboard: ${url}`,
  };
}
