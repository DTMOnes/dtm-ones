"use client";

import { createContext, useContext } from "react";
import { useFormContext } from "react-hook-form";

import LeaguesField from "@/components/form/leagues-field";
import { SuggestField } from "@/components/form/suggest-field";
import {
  clubKey,
  matchSuggestions,
  type CareerSuggestions,
  type KnownClub,
} from "@/utils/career-suggestions";

/** The names already in any Career; ClientCareer provides them. */
export const CareerSuggestionsContext = createContext<CareerSuggestions>({
  clubs: [],
  leagues: [],
  titles: [],
});

/**
 * Club, suggesting the clubs already saved. Picking one also fills Country when
 * empty, never League: a club's league changes with promotion and relegation.
 */
export function ClubField({ disabled }: { disabled?: boolean }) {
  const { clubs } = useContext(CareerSuggestionsContext);
  const { getValues, setValue } = useFormContext();

  function fillCountry(club: string) {
    const known = clubs.find((item) => clubKey(item.club) === clubKey(club));
    if (known?.country && !getValues("country")) {
      setValue("country", known.country, { shouldDirty: true });
    }
  }

  return (
    <SuggestField
      name="club"
      label="Club"
      placeholder="Start typing: saved clubs show up"
      disabled={disabled}
      suggestions={(typed) =>
        matchSuggestions(
          clubs.map((club: KnownClub) => ({
            value: club.club,
            hint: [club.league, club.country].filter(Boolean).join(" · "),
          })),
          typed,
        )
      }
      onPick={fillCountry}
      // A saved club typed out in full counts as picked.
      onType={fillCountry}
    />
  );
}

/** An award's Title, suggesting the titles already saved. */
export function TitleField({ disabled }: { disabled?: boolean }) {
  const { titles } = useContext(CareerSuggestionsContext);
  return (
    <SuggestField
      name="title"
      label="Title"
      placeholder="Start typing: saved titles show up"
      disabled={disabled}
      suggestions={(typed) =>
        matchSuggestions(
          titles.map((value) => ({ value })),
          typed,
        )
      }
    />
  );
}

/** Leagues, suggesting the leagues already saved. */
export function CareerLeaguesField({ disabled }: { disabled?: boolean }) {
  const { leagues } = useContext(CareerSuggestionsContext);
  return (
    <LeaguesField
      name="league"
      label="Leagues (optional)"
      placeholder="Start typing: saved leagues show up"
      disabled={disabled}
      suggestions={leagues}
    />
  );
}
