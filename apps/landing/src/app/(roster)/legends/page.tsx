import type { Metadata } from "next";
import { positionName } from "@dtm/database";

import Legends from "@/components/Legends";
import Gate from "@/components/Roster/Gate";
import { hasPlayersAccess } from "@/lib/roster/access";
import { listPublicLegends } from "@/lib/roster/queries";

import styles from "./styles.module.scss";

export const metadata: Metadata = {
  title: "Legends | DTMones",
  description: "The players who wrote DTMones' history.",
};

export default async function Page() {
  // ponytail: same password as the Clients list while Legends is being built; drop the gate to open it.
  if (!(await hasPlayersAccess())) {
    return <Gate />;
  }

  const legends = (await listPublicLegends()).map((legend) => ({
    ...legend,
    position: legend.categoryName
      ? positionName(legend.categoryName, "profile")
      : null,
  }));

  return (
    <main className={styles.main}>
      <div className={styles.dots} aria-hidden />
      <div className={styles.inner}>
        <p className="kicker">Hall of fame</p>
        <h1 className={styles.title}>Legends</h1>
        <p className={styles.intro}>
          The players who wrote DTMones&apos; history, on and off the court.
        </p>

        <p className={`kicker ${styles.listKicker}`}>
          {/* One flex item, so the name sits a normal space after "Forever". */}
          <span>
            Forever <span className="brand">DTMones</span>
          </span>
        </p>
        <h2 className={styles.subtitle}>The legends</h2>
        {legends.length > 0 ? (
          <Legends legends={legends} />
        ) : (
          <p className={styles.empty}>Our legends are on their way.</p>
        )}
      </div>
    </main>
  );
}
