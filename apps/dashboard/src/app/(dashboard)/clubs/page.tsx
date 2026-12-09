import { Suspense } from "react";
import { ShieldIcon } from "@phosphor-icons/react/ssr";

import {
  KeepNameButton,
  RenameClubDialog,
} from "@/components/clubs/club-actions";
import {
  ListEmpty,
  PageHeader,
  PageShell,
  PageToolbar,
} from "@/components/page/page-frame";
import SearchBar from "@/components/players/search-bar";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { db } from "@/lib/db";
import { clubSearchKey } from "@/utils/career-suggestions";
import { groupDuplicates } from "@/utils/club-duplicates";
import { listClubs, type SavedClub } from "@/utils/clubs";

function clubDetail(club: SavedClub): string {
  return [
    `${club.clients} ${club.clients === 1 ? "Client" : "Clients"}`,
    ...club.countries,
  ].join(" · ");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? clubSearchKey(sp.q) : "";

  const clubs = await listClubs(db);
  const shown = q
    ? clubs.filter((club) => clubSearchKey(club.club).includes(q))
    : clubs;
  const duplicates = groupDuplicates(shown);

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Clubs"
          description="Every club saved in a Career. Fix a name, or merge two spellings of the same club into one."
        />
        <PageToolbar>
          <div className="min-w-0 flex-1 basis-48">
            <Suspense>
              <SearchBar placeholder="Search clubs by name..." />
            </Suspense>
          </div>
        </PageToolbar>
      </div>

      {duplicates.length > 0 ? (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-lg">Possible duplicates</h2>
            <p className="text-muted-foreground text-sm">
              The same club saved more than one way. Keep the right name and the
              others become it.
            </p>
          </div>
          {duplicates.map((group) => (
            <ItemGroup
              key={group[0]!.club}
              className="border-primary border-l-3 bg-secondary/40"
            >
              {group.map((club) => (
                <Item key={club.club} variant="muted">
                  <ItemContent>
                    <ItemTitle>{club.club}</ItemTitle>
                    <ItemDescription>{clubDetail(club)}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <KeepNameButton
                      keep={club}
                      others={group.filter((other) => other !== club)}
                    />
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          ))}
        </section>
      ) : null}

      {shown.length === 0 ? (
        <ListEmpty
          icon={ShieldIcon}
          title="No clubs found"
          description="Clubs show up here once they are saved in a Client's Career."
        />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-lg">
            All clubs{" "}
            <span className="text-muted-foreground">({shown.length})</span>
          </h2>
          <ItemGroup>
            {shown.map((club) => (
              <Item key={club.club} variant="muted">
                <ItemContent>
                  <ItemTitle>{club.club}</ItemTitle>
                  <ItemDescription>{clubDetail(club)}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <RenameClubDialog club={club} clubs={clubs} />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </section>
      )}
    </PageShell>
  );
}
