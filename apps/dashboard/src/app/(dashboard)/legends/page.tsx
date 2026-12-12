import { StarIcon } from "@phosphor-icons/react/ssr";

import { LegendList } from "@/components/legends/legend-list";
import { NewLegendButton } from "@/components/legends/new-legend-button";
import { ListEmpty, PageHeader, PageShell } from "@/components/page/page-frame";
import { db } from "@/lib/db";
import { listLegends } from "@/utils/legends";

export default async function Page() {
  const legends = await listLegends(db);
  const totals = [
    { label: "Total", value: legends.length },
    {
      label: "Public",
      value: legends.filter((legend) => legend.visibility === "public").length,
    },
    {
      label: "Private",
      value: legends.filter((legend) => legend.visibility === "private").length,
    },
  ];

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Legends"
          description="Retired players on the landing's Legends page."
          actions={<NewLegendButton />}
        />
        <dl className="grid grid-cols-3 gap-2 sm:max-w-md">
          {totals.map((total, i) => (
            <div
              key={total.label}
              className={
                i === 0
                  ? "bg-card ring-foreground/10 border-primary border-l-3 px-3 py-2 ring-1"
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
      </div>

      {legends.length === 0 ? (
        <ListEmpty
          icon={StarIcon}
          title="No Legends yet"
          description='Create one with the "New Legend" button.'
        />
      ) : (
        <LegendList legends={legends} />
      )}
    </PageShell>
  );
}
