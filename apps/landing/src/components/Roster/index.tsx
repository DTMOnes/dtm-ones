"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

import Grid from "@/components/Grid";
import GridLoading from "@/components/Grid/Loading";
import { SearchIcon } from "@/components/icons";
import type { RosterTab } from "@dtm/database";

import { ROSTER_TAB_LABELS } from "@/lib/roster/constants";
import type { PublicRosterPlayer } from "@/types/roster";

import styles from "./styles.module.scss";

type FilterItem = { id: string; name: string };

const ALL_ID = "all";

/** Tabs, position chips, name search and the card grid; all of it lives in the URL. */
export default function Roster({
  tabs,
  tab,
  filters,
  clients,
  hasMore,
  q,
  categoryIds,
}: {
  /** Empty when fewer than two tabs have Clients: no tab bar then. */
  tabs: RosterTab[];
  tab: RosterTab | undefined;
  /** Positions; none on the Coaches tab. */
  filters: FilterItem[];
  clients: PublicRosterPlayer[];
  hasMore: boolean;
  q: string | undefined;
  categoryIds: string[];
}) {
  const { replace } = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(q ?? "");

  const navigate = (params: URLSearchParams) => {
    startTransition(() => {
      replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const handleSearch = useDebouncedCallback((next: string) => {
    const params = new URLSearchParams(searchParams);
    if (next) {
      params.set("q", next);
    } else {
      params.delete("q");
    }
    navigate(params);
  }, 300);

  const setFilter = (id: string) => {
    const params = new URLSearchParams(searchParams);
    params.delete("c");
    if (id !== ALL_ID) {
      params.set("c", id);
    }
    navigate(params);
  };

  // Each tab has its own positions, so switching drops the chosen one.
  const setTab = (next: RosterTab) => {
    const params = new URLSearchParams(searchParams);
    params.delete("c");
    params.delete("kind");
    params.set("tab", next);
    navigate(params);
  };

  // On phones the tab bar scrolls sideways: keep the chosen tab in view.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);

  const activeId = categoryIds[0] ?? ALL_ID;
  const chips = [{ id: ALL_ID, name: "All" }, ...filters];

  return (
    <>
      {tabs.length > 0 ? (
        <div
          ref={tabsRef}
          className={styles.tabs}
          role="tablist"
          aria-label="Roster"
        >
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === tab}
              className={
                id === tab ? `${styles.tab} ${styles.tabOn}` : styles.tab
              }
              onClick={() => setTab(id)}
            >
              {ROSTER_TAB_LABELS[id]}
            </button>
          ))}
        </div>
      ) : null}
      <div
        className={
          tabs.length > 0
            ? `${styles.toolbar} ${styles.toolbarTabs}`
            : styles.toolbar
        }
      >
        {filters.length > 0 ? (
          <div className={styles.chipsRow}>
            <span className={styles.chipsLabel} id="roster-filter-label">
              Position
            </span>
            <div
              className={styles.chips}
              role="radiogroup"
              aria-labelledby="roster-filter-label"
            >
              {chips.map((chip) => {
                const active = chip.id === activeId;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={
                      active ? `${styles.chip} ${styles.chipOn}` : styles.chip
                    }
                    onClick={() => setFilter(chip.id)}
                  >
                    {chip.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
        <label className={styles.search}>
          <SearchIcon />
          <input
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              handleSearch(event.target.value);
            }}
          />
        </label>
      </div>

      {isPending ? (
        <GridLoading />
      ) : (
        <Grid
          key={`${q ?? ""}:${tab ?? ""}:${categoryIds.join(",")}`}
          clients={clients}
          hasMore={hasMore}
          q={q}
          categoryIds={categoryIds}
          tab={tab}
          onClear={() => {
            setQuery("");
            navigate(new URLSearchParams(tab ? { tab } : {}));
          }}
        />
      )}
    </>
  );
}
