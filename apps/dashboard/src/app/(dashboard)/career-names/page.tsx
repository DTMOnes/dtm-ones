import { Suspense } from "react";
import Link from "next/link";
import { ShieldIcon } from "@phosphor-icons/react/ssr";

import {
  KeepNameButton,
  RenameNameDialog,
} from "@/components/career-names/name-actions";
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
import { cn } from "@/lib/utils";
import { NAME_KINDS, type NameKind } from "@/lib/validation/career-names";
import { clubSearchKey } from "@/utils/career-suggestions";
import { listNames, type SavedName } from "@/utils/career-names";
import { groupDuplicates } from "@/utils/name-duplicates";

const TABS: Record<NameKind, { label: string; plural: string }> = {
  club: { label: "Clubs", plural: "clubs" },
  league: { label: "Leagues", plural: "leagues" },
  title: { label: "Titles", plural: "titles" },
};

function detail(item: SavedName): string {
  return [
    `${item.clients} ${item.clients === 1 ? "Client" : "Clients"}`,
    ...item.countries,
  ].join(" · ");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const kind: NameKind = NAME_KINDS.find((value) => value === sp.tab) ?? "club";
  const q = typeof sp.q === "string" ? clubSearchKey(sp.q) : "";
  const { plural } = TABS[kind];

  const names = await listNames(db, kind);
  const shown = q
    ? names.filter((item) => clubSearchKey(item.name).includes(q))
    : names;
  const duplicates = groupDuplicates(shown);

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Career names"
          description="Clubs, leagues and titles saved on Clients. Fix a name, or merge two spellings of the same one."
        />
        <nav aria-label="Names" className="flex gap-2">
          {NAME_KINDS.map((value) => (
            <Link
              key={value}
              href={
                value === "club"
                  ? "/career-names"
                  : `/career-names?tab=${value}`
              }
              aria-current={value === kind ? "page" : undefined}
              className={cn(
                "border-input hover:bg-muted inline-flex items-center border text-sm font-medium transition-colors",
                "bg-card h-9 rounded-none px-4",
                value === kind && "border-primary bg-primary/15 text-primary",
              )}
            >
              {TABS[value].label}
            </Link>
          ))}
        </nav>
        <PageToolbar>
          <div className="min-w-0 flex-1 basis-48">
            <Suspense key={kind}>
              <SearchBar placeholder={`Search ${plural} by name...`} />
            </Suspense>
          </div>
        </PageToolbar>
      </div>

      {duplicates.length > 0 ? (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-lg">Possible duplicates</h2>
            <p className="text-muted-foreground text-sm">
              The same name saved more than one way. Keep the right one and the
              others become it.
            </p>
          </div>
          {duplicates.map((group) => (
            <ItemGroup
              key={group[0]!.name}
              className="border-primary bg-secondary/40 border-l-3"
            >
              {group.map((item) => (
                <Item key={item.name} variant="muted">
                  <ItemContent>
                    <ItemTitle>{item.name}</ItemTitle>
                    <ItemDescription>{detail(item)}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <KeepNameButton
                      kind={kind}
                      keep={item}
                      others={group.filter((other) => other !== item)}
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
          title={`No ${plural} found`}
          description={`${TABS[kind].label} show up here once they are saved on a Client.`}
        />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-lg">
            All {plural}{" "}
            <span className="text-muted-foreground">({shown.length})</span>
          </h2>
          <ItemGroup>
            {shown.map((item) => (
              <Item key={item.name} variant="muted">
                <ItemContent>
                  <ItemTitle>{item.name}</ItemTitle>
                  <ItemDescription>{detail(item)}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <RenameNameDialog kind={kind} item={item} names={names} />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </section>
      )}
    </PageShell>
  );
}
