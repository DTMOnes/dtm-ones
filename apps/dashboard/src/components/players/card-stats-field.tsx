"use client";

import { useState } from "react";
import { useController } from "react-hook-form";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Toggle } from "@/components/ui/toggle";
import {
  CARD_STATS,
  CARD_STATS_MAX,
  type CardStatKey,
} from "@/config/card-stats";

/** The season stats the roster card shows, in the order picked (up to four). */
export function CardStatsField({
  name,
  disabled,
}: {
  name: string;
  disabled?: boolean;
}) {
  const { field } = useController({ name });
  const picked = (field.value ?? []) as CardStatKey[];
  const [full, setFull] = useState(false);

  function toggle(key: CardStatKey) {
    if (picked.includes(key)) {
      setFull(false);
      field.onChange(picked.filter((pick) => pick !== key));
    } else if (picked.length >= CARD_STATS_MAX) {
      setFull(true);
    } else {
      field.onChange([...picked, key]);
    }
  }

  return (
    <Field className="flex flex-col gap-2">
      <FieldLabel>
        Show on the roster card
        <span className="text-muted-foreground font-normal">
          {picked.length} of {CARD_STATS_MAX}
        </span>
      </FieldLabel>
      <div className="flex flex-wrap gap-2">
        {CARD_STATS.map(({ key, label }) => {
          const order = picked.indexOf(key);
          return (
            <Toggle
              key={key}
              variant="outline"
              pressed={order >= 0}
              onPressedChange={() => toggle(key)}
              disabled={disabled}
              className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary"
            >
              {label}
              {order >= 0 ? (
                <span className="text-xs tabular-nums opacity-75">
                  {order + 1}
                </span>
              ) : null}
            </Toggle>
          );
        })}
      </div>
      <FieldDescription className={full ? "text-destructive" : undefined}>
        {full
          ? `The card fits ${CARD_STATS_MAX}. Unpick one first.`
          : "The number is the order on the card."}
      </FieldDescription>
    </Field>
  );
}
