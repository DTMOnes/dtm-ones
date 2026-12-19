import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { schema } from "@dtm/database";
import { UsersIcon } from "@phosphor-icons/react/ssr";

import { CreateClientDialog } from "@/components/clients/create-client-dialog";
import { ParamFilter } from "@/components/clients/param-filter";
import { ViewToggle } from "@/components/clients/view-toggle";
import {
  ListEmpty,
  ListRowAvatar,
  ListRowChevron,
  ListRowMeta,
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
import {
  clientDisplayName,
  kindLabel,
  listClients,
  type ClientKind,
} from "@/utils/clients";
import { personInitials, visibilityLabel } from "@/utils/list-row";
import { PLAYER_ROSTER_TABS, rosterTabChip } from "@/utils/roster-tab";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    kind?: string;
    visibility?: string;
    category?: string;
    tab?: string;
    sort?: string;
    view?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const kind: ClientKind | undefined =
    sp.kind === "player" || sp.kind === "coach" ? sp.kind : undefined;
  const visibility =
    sp.visibility === "public" || sp.visibility === "private"
      ? sp.visibility
      : undefined;
  const rosterTab = PLAYER_ROSTER_TABS.find(
    (tab) => tab.value === sp.tab,
  )?.value;
  const grid = sp.view === "grid";

  const categories = await db.query.categories.findMany({
    columns: { id: true, name: true },
    orderBy: [asc(schema.categories.name)],
  });
  const categoryId = categories.some((category) => category.id === sp.category)
    ? sp.category
    : undefined;

  const clients = await listClients(db, {
    kind,
    visibility,
    categoryId,
    rosterTab,
    q: q || undefined,
    order: sp.sort === "oldest" ? "oldest" : "newest",
  });
  // Totals ignore the filters: every Client not in Trash.
  const filtered = Boolean(kind || visibility || categoryId || rosterTab || q);
  const all = filtered ? await listClients(db) : clients;
  const totals = [
    { label: "Total", value: all.length },
    { label: "Players", value: all.filter((c) => c.kind === "player").length },
    { label: "Coaches", value: all.filter((c) => c.kind === "coach").length },
    {
      label: "Public",
      value: all.filter((c) => c.visibility === "public").length,
    },
    {
      label: "Private",
      value: all.filter((c) => c.visibility === "private").length,
    },
    {
      label: "DTM Argentina",
      value: all.filter((c) => c.dtmArgentina).length,
      tab: true,
    },
    {
      label: "DTM Fem",
      value: all.filter((c) => c.dtmFem).length,
      tab: true,
    },
  ];

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Clients"
          description="Players and Coaches the agency represents."
          actions={<CreateClientDialog />}
        />
        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {totals.map((total, i) => (
            <div
              key={total.label}
              className={
                i === 0
                  ? "bg-card ring-foreground/10 border-primary border-l-3 px-3 py-2 ring-1"
                  : "tab" in total
                    ? "bg-secondary ring-primary/40 px-3 py-2 ring-1"
                    : "bg-card ring-foreground/10 px-3 py-2 ring-1"
              }
            >
              <dt className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                {total.label}
              </dt>
              <dd className="font-heading text-2xl tabular-nums">
                {total.value}
              </dd>
            </div>
          ))}
        </dl>
        <PageToolbar>
          <div className="min-w-0 flex-1 basis-56">
            <Suspense>
              <SearchBar placeholder="Search by name, club, league or title..." />
            </Suspense>
          </div>
          <Suspense>
            <ParamFilter
              param="kind"
              label="Type"
              allLabel="All"
              options={[
                { value: "player", label: "Player" },
                { value: "coach", label: "Coach" },
              ]}
            />
            <ParamFilter
              param="visibility"
              label="Visibility"
              allLabel="All"
              options={[
                { value: "public", label: "Public" },
                { value: "private", label: "Private" },
              ]}
            />
            <ParamFilter
              param="category"
              label="Category"
              allLabel="All"
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
            />
            <ParamFilter
              param="tab"
              label="Roster tab"
              allLabel="All"
              options={PLAYER_ROSTER_TABS}
            />
            <ParamFilter
              param="sort"
              label="Added"
              allLabel="Newest first"
              options={[{ value: "oldest", label: "Oldest first" }]}
            />
            <ViewToggle />
          </Suspense>
        </PageToolbar>
      </div>

      {clients.length === 0 ? (
        <ListEmpty
          icon={UsersIcon}
          title="No Clients found"
          description='Create a Client with the "New Client" button.'
        />
      ) : grid ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {clients.map((client) => {
            const name = clientDisplayName(client.kind, client.name);
            return (
              <li key={client.id}>
                <Link
                  href={`/clients/${client.id}`}
                  className="group bg-card ring-foreground/10 hover:ring-primary flex h-full flex-col overflow-hidden ring-1 transition-shadow"
                >
                  <div className="bg-secondary relative aspect-[4/5] overflow-hidden">
                    {client.presentationImageUrl ? (
                      <Image
                        src={client.presentationImageUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1536px) 17vw, (min-width: 1024px) 20vw, (min-width: 640px) 25vw, 33vw"
                        className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="text-primary/60 font-heading absolute inset-0 flex items-center justify-center text-3xl">
                        {personInitials(client.name)}
                      </span>
                    )}
                    <span
                      className={
                        client.visibility === "public"
                          ? "bg-primary text-primary-foreground absolute top-1.5 left-1.5 px-1.5 py-px text-[11px] font-medium"
                          : "bg-card text-muted-foreground absolute top-1.5 left-1.5 px-1.5 py-px text-[11px] font-medium"
                      }
                    >
                      {visibilityLabel(client.visibility)}
                    </span>
                    {rosterTabChip(client) ? (
                      <span className="bg-secondary text-primary ring-primary/40 ring-1 absolute top-1.5 right-1.5 px-1.5 py-px text-[11px] font-medium">
                        {rosterTabChip(client)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-0.5 px-2.5 py-2">
                    <span className="truncate text-[13px] font-medium">
                      {name}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {[kindLabel(client.kind), client.categoryName]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {client.careerMatches.length > 0 ? (
                      <span className="text-primary truncate text-xs">
                        {client.careerMatches.join(" / ")}
                      </span>
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <ItemGroup>
          {clients.map((client) => (
            <Item
              key={client.id}
              variant="muted"
              asChild
              // A blue bar on the left marks the public Clients.
              className={
                client.visibility === "public"
                  ? "border-l-primary border-l-[3px]"
                  : "border-l-foreground/15 border-l-[3px]"
              }
            >
              <Link href={`/clients/${client.id}`}>
                <ListRowAvatar name={client.name} />
                <ItemContent>
                  <ItemTitle>
                    {clientDisplayName(client.kind, client.name)}
                  </ItemTitle>
                  {client.categoryName ? (
                    <ItemDescription>{client.categoryName}</ItemDescription>
                  ) : null}
                  {client.careerMatches.length > 0 ? (
                    // The search found a club in this Client's Career.
                    <ItemDescription className="text-primary line-clamp-none">
                      {client.careerMatches.join(" / ")}
                    </ItemDescription>
                  ) : null}
                </ItemContent>
                <ItemActions>
                  {rosterTabChip(client) ? (
                    <span className="bg-secondary text-primary ring-primary/40 ring-1 px-1.5 py-px text-[11px] font-medium">
                      {rosterTabChip(client)}
                    </span>
                  ) : null}
                  <ListRowMeta>{kindLabel(client.kind)}</ListRowMeta>
                  {client.visibility === "public" ? (
                    <span className="text-primary text-sm font-medium">
                      {visibilityLabel(client.visibility)}
                    </span>
                  ) : (
                    <ListRowMeta>
                      {visibilityLabel(client.visibility)}
                    </ListRowMeta>
                  )}
                  <ListRowChevron />
                </ItemActions>
              </Link>
            </Item>
          ))}
        </ItemGroup>
      )}
    </PageShell>
  );
}
