import type { RosterTab } from "@dtm/database";

import { ROSTER_TAB_LABELS } from "@/lib/roster/constants";

type RawSearchParams = {
  q?: string;
  c?: string | string[];
  tab?: string | string[];
  /** Before tabs, Coaches was ?kind=coach; old links still open the Coaches tab. */
  kind?: string | string[];
};

type NormalizedSearchParams = {
  q: string | undefined;
  c: string[];
  tab: RosterTab | undefined;
};

const first = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

function normalizeQ(value?: string): string | undefined {
  const normalized = value?.trim();
  return normalized && normalized.length <= 50 ? normalized : undefined;
}

function normalizeC(value?: string | string[]): string[] {
  const categories = Array.isArray(value) ? value : value ? [value] : [];
  return [
    ...new Set(categories.map((category) => category.trim()).filter(Boolean)),
  ];
}

function normalizeTab(params: RawSearchParams): RosterTab | undefined {
  const raw = first(params.tab);
  if (raw && Object.hasOwn(ROSTER_TAB_LABELS, raw)) return raw as RosterTab;
  return first(params.kind) === "coach" ? "coaches" : undefined;
}

export function normalizeSearchParams(
  params: RawSearchParams,
): NormalizedSearchParams {
  const tab = normalizeTab(params);

  return {
    q: normalizeQ(params.q),
    // Coaches have no positions.
    c: tab === "coaches" ? [] : normalizeC(params.c),
    tab,
  };
}
