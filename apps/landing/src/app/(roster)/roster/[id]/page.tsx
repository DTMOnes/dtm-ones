import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { listAgencyPosts, postsWithHashtag } from "@/lib/instagram";
import { getPublicRosterPlayer } from "@/lib/roster/queries";
import Profile from "@/components/Profile";
import { profileSummary } from "@/utils/player-display";
import type { NewsPost } from "@/types/roster";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const client = await getPublicRosterPlayer(id);

  if (!client) {
    return { title: "Roster | DTMones" };
  }

  // Shared links (WhatsApp, Instagram...) show the player, not the agency card.
  // The image is ./opengraph-image.tsx.
  const title = `${client.full_name} | DTMones`;
  const description =
    profileSummary(client) || `Profile for ${client.full_name} at DTMones.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "DTMones",
      type: "profile",
      locale: "en_US",
      url: `/roster/${client.slug}`,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getPublicRosterPlayer(id);

  if (!client) {
    notFound();
  }

  // Old /roster/<uuid> links (shared before slugs) move to the readable one.
  if (id !== client.slug) {
    permanentRedirect(`/roster/${client.slug}`);
  }

  // Two rows of four: the agency's Instagram posts tagged with this Client's hashtag.
  const news: NewsPost[] = client.instagram_hashtag
    ? postsWithHashtag(
        await listAgencyPosts(),
        client.instagram_hashtag,
        8,
      ).map((post) => ({
        src: post.image,
        alt:
          post.caption.split("\n")[0]?.slice(0, 120) ||
          `${client.full_name} on Instagram`,
        href: post.permalink,
      }))
    : [];

  return <Profile client={client} news={news} />;
}
