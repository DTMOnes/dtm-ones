import { FlagIcon } from "@phosphor-icons/react/ssr";

import { CurrentNationalTeamList } from "@/components/national-teams/current-national-team-list";
import { ListEmpty, PageHeader, PageShell } from "@/components/page/page-frame";
import { db } from "@/lib/db";
import { listCurrentNationalTeams } from "@/utils/national-teams";

export default async function Page() {
  const periods = await listCurrentNationalTeams(db);

  return (
    <PageShell>
      <PageHeader
        title="National teams"
        description="Clients who play for their national team now. End a period once it is over."
      />

      {periods.length === 0 ? (
        <ListEmpty
          icon={FlagIcon}
          title="No ongoing national team periods"
          description="A period shows here while it has no end year."
        />
      ) : (
        <CurrentNationalTeamList periods={periods} />
      )}
    </PageShell>
  );
}
