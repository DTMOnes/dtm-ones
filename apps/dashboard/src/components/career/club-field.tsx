"use client";

import { createContext, useContext, useId, useState } from "react";
import { get, useFormContext } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { clubKey, clubSearchKey, type KnownClub } from "@/utils/career-clubs";

/** The clubs already in any Career; ClientCareer provides them. */
export const KnownClubsContext = createContext<KnownClub[]>([]);

const MAX_SUGGESTIONS = 8;

/**
 * The Club field, suggesting the clubs already saved as Staff type. Picking one
 * also fills League and Country when they are still empty, so the same club is
 * saved the same way on every Client. A new club is typed as before.
 */
export function ClubField({ disabled }: { disabled?: boolean }) {
  const clubs = useContext(KnownClubsContext);
  const inputId = useId();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const {
    register,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext();
  const error = get(errors, "club")?.message as string | undefined;

  const value = (watch("club") as string | undefined) ?? "";
  const typed = clubSearchKey(value);
  const suggestions = typed
    ? clubs
        .filter((club) => clubSearchKey(club.club).includes(typed))
        .filter((club) => clubKey(club.club) !== clubKey(value))
        .slice(0, MAX_SUGGESTIONS)
    : [];
  const shown = open && suggestions.length > 0;

  function fillEmpty(known: KnownClub) {
    if (!getValues("league") && known.league) {
      setValue("league", known.league, { shouldDirty: true });
    }
    if (!getValues("country") && known.country) {
      setValue("country", known.country, { shouldDirty: true });
    }
  }

  function pick(known: KnownClub) {
    setValue("club", known.club, { shouldDirty: true, shouldValidate: true });
    fillEmpty(known);
    setOpen(false);
  }

  const field = register("club", {
    onChange: (event: { target: { value: string } }) => {
      setOpen(true);
      setActive(0);
      // A saved club typed out in full counts as picked.
      const exact = clubs.find(
        (club) => clubKey(club.club) === clubKey(event.target.value),
      );
      if (exact) fillEmpty(exact);
    },
    onBlur: () => setOpen(false),
  });

  return (
    <Field className="flex flex-col gap-2">
      <FieldLabel htmlFor={inputId}>Club</FieldLabel>
      <div className="relative">
        <Input
          type="text"
          id={inputId}
          placeholder="Start typing: saved clubs show up"
          autoComplete="off"
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown ? `${listId}-${active}` : undefined}
          disabled={disabled}
          {...field}
          onKeyDown={(event) => {
            if (!shown) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((active + 1) % suggestions.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((active - 1 + suggestions.length) % suggestions.length);
            } else if (event.key === "Enter") {
              event.preventDefault();
              pick(suggestions[active]!);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        {shown ? (
          <ul
            id={listId}
            role="listbox"
            className="bg-popover text-popover-foreground ring-foreground/10 absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto py-1 shadow-md ring-1"
          >
            {suggestions.map((club, index) => (
              <li
                key={club.club}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                // mousedown, so the input keeps focus until the pick lands
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(club);
                }}
                onMouseEnter={() => setActive(index)}
                className={
                  index === active
                    ? "bg-secondary flex cursor-pointer flex-col px-3 py-1.5"
                    : "flex cursor-pointer flex-col px-3 py-1.5"
                }
              >
                <span className="text-sm">{club.club}</span>
                {club.league || club.country ? (
                  <span className="text-muted-foreground text-xs">
                    {[club.league, club.country].filter(Boolean).join(" · ")}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {error && <FieldError errors={[{ message: error }]} />}
    </Field>
  );
}
