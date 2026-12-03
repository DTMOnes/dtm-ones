import type { Metadata } from "next";

import Roster from "@/components/Roster";
import Gate from "@/components/Roster/Gate";
import { hasPlayersAccess } from "@/lib/roster/access";
import {
  listPublicRosterCategories,
  listPublicRosterPlayers,
  listPublicRosterTabs,
} from "@/lib/roster/queries";
import { normalizeSearchParams } from "@/utils/normalize-search-params";

import styles from "./styles.module.scss";

export const metadata: Metadata = {
  title: "The Team | DTMones",
  description: "Players and Coaches represented by DTMones.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    c?: string | string[];
    tab?: string | string[];
    kind?: string | string[];
  }>;
}) {
  if (!(await hasPlayersAccess())) {
    return <Gate />;
  }

  const { q, c, tab: requested } = normalizeSearchParams(await searchParams);

  // Only tabs with public Clients; an empty or unknown one falls back to the first.
  const tabs = await listPublicRosterTabs();
  const tab = requested && tabs.includes(requested) ? requested : tabs[0];

  const categories =
    tab === "coaches" ? [] : await listPublicRosterCategories(tab);
  const knownByLower = new Map(
    categories.map((category) => [category.id.toLowerCase(), category.id]),
  );
  const categoryIds = c
    .map((id) => knownByLower.get(id.toLowerCase()))
    .filter((id): id is string => id !== undefined);

  const { clients, hasMore } = await listPublicRosterPlayers({
    q,
    categoryIds,
    tab,
  });

  return (
    <main className={styles.main}>
      <div className={styles.inner}>
        <p className="kicker">Roster</p>
        <h1 className={styles.title}>The team</h1>
        <Roster
          // A single tab needs no tab bar: the list looks as it always did.
          tabs={tabs.length > 1 ? tabs : []}
          tab={tab}
          filters={categories.map(({ id, name }) => ({ id, name }))}
          clients={clients}
          hasMore={hasMore}
          q={q}
          categoryIds={categoryIds}
        />
      </div>
    </main>
  );
}
