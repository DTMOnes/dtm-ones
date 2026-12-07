"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { get, useFormContext } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Suggestion } from "@/utils/career-suggestions";

/**
 * A list of suggestions under an input, driven by the keyboard (arrows, Enter,
 * Escape) or the mouse. The caller filters the suggestions and says what a pick
 * does.
 */
export function useSuggestions(
  suggestions: Suggestion[],
  onPick: (suggestion: Suggestion) => void,
) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const shown = open && suggestions.length > 0;
  const current = Math.min(active, suggestions.length - 1);

  function pick(suggestion: Suggestion) {
    onPick(suggestion);
    setOpen(false);
  }

  return {
    shown,
    /** Spread on the input. */
    inputProps: {
      role: "combobox",
      "aria-expanded": shown,
      "aria-controls": listId,
      "aria-autocomplete": "list" as const,
      "aria-activedescendant": shown ? `${listId}-${current}` : undefined,
    },
    /** Call as Staff type: opens the list, first suggestion active. */
    typed() {
      setOpen(true);
      setActive(0);
    },
    close() {
      setOpen(false);
    },
    /** Handles the list's keys; true when the key was the list's. */
    keyDown(event: KeyboardEvent): boolean {
      if (!shown) return false;
      if (event.key === "ArrowDown") {
        setActive((current + 1) % suggestions.length);
      } else if (event.key === "ArrowUp") {
        setActive((current - 1 + suggestions.length) % suggestions.length);
      } else if (event.key === "Enter") {
        pick(suggestions[current]!);
      } else if (event.key === "Escape") {
        setOpen(false);
      } else {
        return false;
      }
      event.preventDefault();
      return true;
    },
    list: shown ? (
      <ul
        id={listId}
        role="listbox"
        className="bg-popover text-popover-foreground ring-foreground/10 absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto py-1 shadow-md ring-1"
      >
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === current}
            // mousedown, so the input keeps focus until the pick lands
            onMouseDown={(event) => {
              event.preventDefault();
              pick(suggestion);
            }}
            onMouseEnter={() => setActive(index)}
            className={
              index === current
                ? "bg-secondary flex cursor-pointer flex-col px-3 py-1.5"
                : "flex cursor-pointer flex-col px-3 py-1.5"
            }
          >
            <span className="text-sm">{suggestion.value}</span>
            {suggestion.hint ? (
              <span className="text-muted-foreground text-xs">
                {suggestion.hint}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    ) : null,
  };
}

/**
 * A text field that suggests names already saved. Picking one sets the field
 * (and runs onPick); a new name is typed as usual.
 */
export function SuggestField({
  name,
  label,
  placeholder,
  disabled,
  suggestions,
  onPick,
  onType,
}: {
  name: string;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  /** Already filtered for what is typed; see matchSuggestions. */
  suggestions: (typed: string) => Suggestion[];
  onPick?: (value: string) => void;
  onType?: (value: string) => void;
}) {
  const inputId = useId();
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const error = get(errors, name)?.message as string | undefined;
  const list = useSuggestions(
    suggestions((watch(name) as string | undefined) ?? ""),
    ({ value }) => {
      setValue(name, value, { shouldDirty: true, shouldValidate: true });
      onPick?.(value);
    },
  );

  const field = register(name, {
    onChange: (event: { target: { value: string } }) => {
      list.typed();
      onType?.(event.target.value);
    },
    onBlur: () => list.close(),
  });

  return (
    <Field className="flex flex-col gap-2">
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <div className="relative">
        <Input
          type="text"
          id={inputId}
          placeholder={placeholder}
          autoComplete="off"
          disabled={disabled}
          {...list.inputProps}
          {...field}
          onKeyDown={(event) => list.keyDown(event)}
        />
        {list.list}
      </div>
      {error && <FieldError errors={[{ message: error }]} />}
    </Field>
  );
}
