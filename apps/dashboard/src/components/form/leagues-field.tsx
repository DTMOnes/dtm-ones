"use client";

import { useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { get, useFormContext } from "react-hook-form";
import { joinLeagues, splitLeagues } from "@dtm/database/career";

import { useSuggestions } from "@/components/form/suggest-field";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { matchSuggestions } from "@/utils/career-suggestions";

/**
 * One or more leagues in a text field: each league is a chip. The form value stays
 * one string, the leagues joined with " / ", so schemas and storage do not change.
 * Suggests the given leagues (the ones already saved) as Staff type.
 */
export default function LeaguesField({
  name,
  label,
  placeholder,
  disabled,
  suggestions = [],
}: {
  name: string;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  suggestions?: string[];
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const [draft, setDraft] = useState("");
  const leagues = splitLeagues(watch(name) as string | undefined);
  const error = get(errors, name)?.message as string | undefined;

  function save(next: string[]) {
    setValue(name, joinLeagues(next), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  // Also on blur, so a league typed without Enter is kept when the form is saved.
  function addDraft() {
    const added = splitLeagues(draft);
    if (added.length === 0) return;
    save([...leagues, ...added]);
    setDraft("");
  }

  const list = useSuggestions(
    matchSuggestions(
      suggestions.map((value) => ({ value })),
      draft,
      leagues,
    ),
    ({ value }) => {
      save([...leagues, value]);
      setDraft("");
    },
  );

  return (
    <Field className="flex flex-col gap-2">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <div className="border-input relative focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 flex-wrap items-center gap-1.5 border bg-transparent px-2 py-1.5 focus-within:ring-3">
        {leagues.map((league, index) => (
          <span
            key={`${league}-${index}`}
            className="bg-primary/10 text-primary border-primary/30 inline-flex items-center gap-1 border py-0.5 pr-1 pl-2 text-xs font-medium"
          >
            {league}
            <button
              type="button"
              className="hover:text-foreground cursor-pointer"
              aria-label={`Remove ${league}`}
              disabled={disabled}
              onClick={() => save(leagues.filter((_, i) => i !== index))}
            >
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={name}
          className="placeholder:text-muted-foreground min-w-32 flex-1 bg-transparent px-1 text-sm outline-none"
          placeholder={
            leagues.length ? "Add another league" : placeholder || label
          }
          autoComplete="off"
          disabled={disabled}
          {...list.inputProps}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            list.typed();
          }}
          onBlur={() => {
            list.close();
            addDraft();
          }}
          onKeyDown={(event) => {
            if (list.keyDown(event)) return;
            if (event.key === "Enter" || event.key === "/") {
              event.preventDefault();
              addDraft();
            } else if (
              event.key === "Backspace" &&
              draft === "" &&
              leagues.length
            ) {
              save(leagues.slice(0, -1));
            }
          }}
        />
        {list.list}
      </div>
      <FieldDescription className="text-xs">
        Press Enter to add each league.
      </FieldDescription>
      {error && <FieldError errors={[{ message: error }]} />}
    </Field>
  );
}
