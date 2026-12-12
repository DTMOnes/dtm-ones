import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import Profile from "@/components/Profile";
import Gate from "@/components/Roster/Gate";
import { listAgencyPosts, postsWithHashtag } from "@/lib/instagram";
import { hasPlayersAccess } from "@/lib/roster/access";
import { getPublicLegend, listPublicLegends } from "@/lib/roster/queries";
import type { NewsPost } from "@/types/roster";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const legend = await getPublicLegend((await params).slug);
  return {
    title: legend ? `${legend.full_name} | DTMones Legends` : "Legends | DTMones",
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // ponytail: same password as the Clients list while Legends is being built; drop the gate to open it.
  if (!(await hasPlayersAccess())) {
    return <Gate />;
  }

  const { slug } = await params;
  const legend = await getPublicLegend(slug);
  if (!legend) {
    notFound();
  }
  if (slug !== legend.slug) {
    permanentRedirect(`/legends/${legend.slug}`);
  }

  const legends = await listPublicLegends();
  const index = legends.findIndex((other) => other.id === legend.id);
  const link = (i: number) => {
    const other = legends[i];
    return other && i !== index ? { slug: other.slug, name: other.name } : null;
  };

  const news: NewsPost[] = legend.instagram_hashtag
    ? postsWithHashtag(
        await listAgencyPosts(),
        legend.instagram_hashtag,
        8,
      ).map((post) => ({
        src: post.image,
        alt:
          post.caption.split("\n")[0]?.slice(0, 120) ||
          `${legend.full_name} on Instagram`,
        href: post.permalink,
      }))
    : [];

  return (
    <Profile
      client={legend}
      news={news}
      legendNav={{ prev: link(index - 1), next: link(index + 1) }}
    />
  );
}
