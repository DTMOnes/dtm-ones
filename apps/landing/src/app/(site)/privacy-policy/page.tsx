import type { Metadata } from "next";
import Link from "next/link";

import LegalDoc from "@/components/Legal";

export const metadata: Metadata = {
  title: "Privacy Policy | DTMones",
  description:
    "How DTMones handles information on the public website. No tracking cookies, no cookie banner.",
};

export default function Page() {
  return (
    <LegalDoc title="Privacy Policy">
      <p>
        This policy describes how the DTMones public website handles
        information. This site does not use tracking cookies and does not show a
        cookie banner.
      </p>

      <h2>Cookies</h2>
      <p>
        We do not use analytics cookies, advertising cookies, or a cookie
        consent tool. We set one cookie, and only if you enter the Players
        access password: it keeps the Players page open for you until you close
        the browser. It holds no personal information and does not track you.
      </p>
      <p>
        Player highlight videos are embedded with YouTube privacy-enhanced mode
        (youtube-nocookie.com). Playing a video may still let YouTube set
        cookies under YouTube policies. That happens only if you press play. We
        do not set those cookies ourselves.
      </p>

      <h2>ContactRequests</h2>
      <p>If you use the contact form, we collect:</p>
      <ul>
        <li>Inquiry reason (seeking representation or looking for a player)</li>
        <li>Email address</li>
        <li>Phone number</li>
        <li>Message</li>
      </ul>
      <p>
        Staff use that information to respond to your inquiry. We do not sell it
        and we do not use it for advertising.
      </p>

      <h2>Private conversations</h2>
      <p>
        If you write to us from the conversation form, we also collect your
        first and last name, the language you write in, and every message you
        and DTMones send in that conversation.
      </p>
      <ul>
        <li>
          You get a private link to your conversation, on the page and by email.
          Anyone with that link can read the conversation, so keep it to
          yourself.
        </li>
        <li>
          We email you that link, and a note when DTMones replies. Emails are
          sent through Resend, our email provider, and only to the address you
          gave us.
        </li>
        <li>
          When DTMones closes a conversation, its link stops working. Staff can
          still see it to follow up on your inquiry.
        </li>
      </ul>
      <p>
        To have your conversation deleted, ask us through the{" "}
        <Link href="/contact">contact form</Link>.
      </p>

      <h2>Browsing</h2>
      <p>
        You can browse the Roster and public pages without creating an account
        and without us identifying you through cookies.
      </p>
      <p>
        We count visits with Vercel Web Analytics, which does not use cookies.
        It records anonymous data such as the pages viewed, the referring site,
        country, and device type. It does not identify you.
      </p>

      <h2>Questions</h2>
      <p>
        For privacy questions, use the <Link href="/contact">contact form</Link>
        . Related terms for using the site are in the{" "}
        <Link href="/terms-of-service">Terms and Conditions</Link>.
      </p>
    </LegalDoc>
  );
}
