"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { PublicLegend } from "@dtm/database";

import { ArrowRightIcon } from "@/components/icons";
import { dtmSeasons, dtmYears, splitName } from "@/utils/player-display";
import { withoutFlagEmoji } from "@/utils/nationality-flags";
import { brandCase } from "@/utils/brand";

import styles from "./styles.module.scss";

type Legend = PublicLegend & { position: string | null };

function Chevron() {
  return (
    <svg
      className={styles.chevron}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/**
 * The Legends as an accordion: one open at a time, the first on load. With a single
 * Legend it stays open, with nothing to close.
 */
export default function Legends({ legends }: { legends: Legend[] }) {
  const [open, setOpen] = useState<string | null>(legends[0]?.id ?? null);
  const single = legends.length === 1;

  return (
    <ul className={styles.list}>
      {legends.map((legend) => {
        const { first, last } = splitName(legend.name);
        const years = dtmYears(legend.dtmFrom, legend.dtmTo);
        const isOpen = single || open === legend.id;
        const panelId = `legend-${legend.id}`;

        if (!isOpen) {
          return (
            <li key={legend.id} className={styles.item}>
              <button
                type="button"
                className={styles.row}
                aria-expanded={false}
                aria-controls={panelId}
                onClick={() => setOpen(legend.id)}
              >
                <span className={styles.thumb}>
                  {legend.presentationImageUrl ? (
                    <Image
                      src={legend.presentationImageUrl}
                      alt=""
                      fill
                      sizes="64px"
                    />
                  ) : null}
                </span>
                <span className={styles.rowName}>
                  {first ? <span className={styles.first}>{first}</span> : null}
                  <span className={styles.lastSmall}>{last}</span>
                  {legend.highlight ? (
                    <span className={styles.highlight}>{legend.highlight}</span>
                  ) : null}
                </span>
                {years ? (
                  <span className={styles.rowYears}>
                    With <span className="brand">DTMones</span> {years}
                  </span>
                ) : null}
                <Chevron />
              </button>
            </li>
          );
        }

        const stats = [
          { label: "Seasons", value: dtmSeasons(legend.dtmFrom, legend.dtmTo) },
          { label: "Clubs", value: legend.clubs },
          { label: "Titles", value: legend.titles },
        ].filter((stat) => stat.value);
        const facts = [
          legend.position,
          withoutFlagEmoji(legend.nationality),
          years ? `With DTMones ${years}` : null,
        ].filter((fact): fact is string => Boolean(fact));

        return (
          <li key={legend.id} className={`${styles.item} ${styles.itemOpen}`}>
            <div id={panelId} className={styles.panel}>
              <div className={styles.photo}>
                {legend.presentationImageUrl ? (
                  <Image
                    src={legend.presentationImageUrl}
                    alt={legend.name}
                    fill
                    sizes="(width < 720px) 40vw, 260px"
                  />
                ) : null}
                {legend.retiredYear ? (
                  <span className={styles.retired}>
                    Retired {legend.retiredYear}
                  </span>
                ) : null}
              </div>
              <div className={styles.body}>
                {first ? <p className={styles.first}>{first}</p> : null}
                <h3 className={styles.last}>
                  <span className="sr-only">{first} </span>
                  {last}
                </h3>
                {facts.length > 0 ? (
                  <p className={styles.facts}>
                    {facts.map((fact, index) => (
                      // Each fact on one line: "With DTM 2009–2021" never breaks at the dash.
                      <span key={fact} className={styles.fact}>
                        {index > 0 ? " · " : null}
                        {brandCase(fact)}
                      </span>
                    ))}
                  </p>
                ) : null}
                {stats.length > 0 ? (
                  <dl className={styles.stats}>
                    {stats.map((stat) => (
                      <div key={stat.label}>
                        <dd>{stat.value}</dd>
                        <dt>{stat.label}</dt>
                      </div>
                    ))}
                  </dl>
                ) : null}
                <div className={styles.actions}>
                  <Link
                    className="btn btn-red"
                    href={`/legends/${legend.slug}`}
                  >
                    View profile
                    <ArrowRightIcon size={18} />
                  </Link>
                  {single ? null : (
                    <button
                      type="button"
                      className={styles.close}
                      aria-expanded
                      aria-controls={panelId}
                      onClick={() => setOpen(null)}
                    >
                      Close
                      <Chevron />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
