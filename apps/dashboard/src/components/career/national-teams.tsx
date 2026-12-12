"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Controller,
  FormProvider,
  get,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import { PlusIcon } from "@phosphor-icons/react";

import {
  addNationalTeamAction,
  removeNationalTeamAction,
  updateNationalTeamAction,
} from "@/actions/clients/career";
import { RowMenu } from "@/components/form/row-menu";
import SubmitButton from "@/components/form/submit-button";
import TextField from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Label } from "@/components/ui/label";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { NATIONAL_TEAM_COUNTRIES } from "@/config/national-team-countries";
import { addNationalTeamSchema } from "@/lib/validation/career";
import {
  nationalTeamYears,
  type NationalTeamPeriod,
} from "@/utils/national-teams";

type FormValues = z.input<typeof addNationalTeamSchema>;

type Country = (typeof NATIONAL_TEAM_COUNTRIES)[number];

const countryByCode = new Map(
  NATIONAL_TEAM_COUNTRIES.map((country) => [country.code, country]),
);
const countryName = new Map(
  NATIONAL_TEAM_COUNTRIES.map((country) => [country.code, country.name]),
);

/** flag-icons 4:3, shown as is. */
export function Flag({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  return (
    <Image
      src={`/assets/flags-4x3/${code}.svg`}
      alt=""
      width={20}
      height={15}
      unoptimized
      className={className ?? "h-[15px] w-5 shrink-0"}
    />
  );
}

function onServerError({
  error,
}: {
  error: { serverError?: { message: string } };
}) {
  if (error.serverError) {
    toast.error(error.serverError.message);
  }
}

function CountryField({ disabled }: { disabled: boolean }) {
  const {
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<FormValues>();
  const error = get(errors, "countryCode")?.message as string | undefined;

  return (
    <Field className="flex flex-col gap-2">
      <FieldLabel htmlFor="countryCode">Country</FieldLabel>
      <Controller
        name="countryCode"
        control={control}
        render={({ field }) => {
          const selected = countryByCode.get(field.value) ?? null;
          return (
            <Combobox
              items={NATIONAL_TEAM_COUNTRIES}
              value={selected}
              disabled={disabled}
              itemToStringLabel={(country: Country) => country.name}
              isItemEqualToValue={(a: Country, b: Country) => a.code === b.code}
              onValueChange={(country: Country | null) => {
                const code = country?.code ?? "";
                // The team name follows the country until Staff types their own
                // ("Bahamas U20").
                const previous = countryName.get(field.value);
                const team = getValues("team").trim();
                if (
                  country &&
                  (!team || (previous && team === `${previous} National Team`))
                ) {
                  setValue("team", `${country.name} National Team`, {
                    shouldValidate: true,
                  });
                }
                field.onChange(code);
              }}
            >
              <div className="relative">
                {selected ? (
                  <span className="pointer-events-none absolute top-1/2 left-2.5 z-10 -translate-y-1/2">
                    <Flag code={selected.code} />
                  </span>
                ) : null}
                <ComboboxInput
                  id="countryCode"
                  placeholder="Search country"
                  aria-invalid={!!error}
                  className={selected ? "w-full [&_input]:pl-9" : "w-full"}
                />
              </div>
              <ComboboxContent>
                <ComboboxEmpty>No country found.</ComboboxEmpty>
                <ComboboxList>
                  {(country: Country) => (
                    <ComboboxItem key={country.code} value={country}>
                      <Flag code={country.code} />
                      {country.name}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          );
        }}
      />
      {error ? <FieldError errors={[{ message: error }]} /> : null}
    </Field>
  );
}

/** Add or edit one stint: country, team, years, and "Still plays" for Present. */
function PeriodForm({
  clientId,
  period,
  onDone,
  legend,
}: {
  clientId: string;
  period?: NationalTeamPeriod;
  onDone?: () => void;
  /** A Legend is retired: no "Still plays" (Present). */
  legend: boolean;
}) {
  const router = useRouter();
  const empty: FormValues = {
    clientId,
    countryCode: period?.countryCode ?? "",
    team: period?.team ?? "",
    fromYear: period ? String(period.fromYear) : "",
    toYear: period?.toYear ? String(period.toYear) : "",
    ongoing: period ? period.toYear === null : false,
  };
  const methods = useForm<
    FormValues,
    unknown,
    z.output<typeof addNationalTeamSchema>
  >({
    resolver: zodResolver(addNationalTeamSchema),
    defaultValues: empty,
  });
  const ongoing = useWatch({ control: methods.control, name: "ongoing" });

  const add = useAction(addNationalTeamAction, {
    onSuccess: () => {
      methods.reset(empty);
      router.refresh();
    },
    onError: onServerError,
  });
  const update = useAction(updateNationalTeamAction, {
    onSuccess: () => {
      onDone?.();
      router.refresh();
    },
    onError: onServerError,
  });
  const busy = add.isExecuting || update.isExecuting;

  return (
    <FormProvider {...methods}>
      <form
        className={
          period
            ? "border-primary/40 bg-card flex flex-col gap-4 border p-4"
            : "flex flex-col gap-4"
        }
        onSubmit={methods.handleSubmit(() => {
          const values = methods.getValues();
          return period
            ? update.executeAsync({ ...values, periodId: period.id })
            : add.executeAsync(values);
        })}
        noValidate
      >
        <input type="hidden" {...methods.register("clientId")} />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_6rem_6rem]">
          <CountryField disabled={busy} />
          <TextField
            name="team"
            label="Team"
            placeholder="Bahamas National Team"
            disabled={busy}
          />
          <TextField
            name="fromYear"
            label="From"
            placeholder="2019"
            disabled={busy}
          />
          <TextField
            name="toYear"
            label="To"
            placeholder={ongoing ? "Present" : "2025"}
            disabled={busy || ongoing}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {legend ? (
            <span />
          ) : (
            <Controller
              name="ongoing"
              control={methods.control}
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={period ? `ongoing-${period.id}` : "ongoing-new"}
                    checked={field.value}
                    disabled={busy}
                    onCheckedChange={(checked) => {
                      field.onChange(checked === true);
                      if (checked === true) {
                        methods.setValue("toYear", "");
                        methods.clearErrors("toYear");
                      }
                    }}
                  />
                  <Label
                    htmlFor={period ? `ongoing-${period.id}` : "ongoing-new"}
                    className="text-sm"
                  >
                    Still plays for this team (Present)
                  </Label>
                </div>
              )}
            />
          )}
          {period ? (
            <div className="flex gap-2">
              <SubmitButton label="Save" isExecuting={update.isExecuting} />
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onDone}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <SubmitButton
              label="Add period"
              icon={<PlusIcon />}
              isExecuting={add.isExecuting}
            />
          )}
        </div>
      </form>
    </FormProvider>
  );
}

/**
 * The national team block at the top of Career: a tick to open it, the stints
 * (each with Edit / Delete), and a form to add another.
 */
export function NationalTeams({
  clientId,
  periods,
  legend,
}: {
  clientId: string;
  periods: NationalTeamPeriod[];
  legend: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(periods.length > 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const remove = useAction(removeNationalTeamAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const hasPeriods = periods.length > 0;

  return (
    <div className="border-border flex flex-col gap-4 border p-4">
      <div className="flex items-center gap-2">
        <Checkbox
          id={`national-team-${clientId}`}
          checked={open || hasPeriods}
          disabled={hasPeriods}
          onCheckedChange={(checked) => setOpen(checked === true)}
        />
        <Label
          htmlFor={`national-team-${clientId}`}
          className="text-sm font-medium"
        >
          Plays or played for a national team
        </Label>
        {hasPeriods ? (
          <span className="text-muted-foreground text-xs">
            (delete the periods to turn it off)
          </span>
        ) : null}
      </div>

      {open || hasPeriods ? (
        <>
          {hasPeriods ? (
            <ul className="flex flex-col gap-2">
              {periods.map((period) => (
                <li key={period.id}>
                  {editingId === period.id ? (
                    <PeriodForm
                      clientId={clientId}
                      period={period}
                      onDone={() => setEditingId(null)}
                      legend={legend}
                    />
                  ) : (
                    <Item variant="muted" className="items-center">
                      <Flag code={period.countryCode} />
                      <ItemContent className="min-w-0">
                        <ItemTitle>
                          {period.team}
                          {period.toYear === null && !legend ? (
                            <span className="bg-primary text-primary-foreground ml-2 px-1.5 py-px text-[11px] font-medium">
                              Current
                            </span>
                          ) : null}
                        </ItemTitle>
                        <ItemDescription>
                          {nationalTeamYears(period)} ·{" "}
                          {countryName.get(period.countryCode) ??
                            period.countryCode}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <RowMenu
                          label={period.team}
                          busy={remove.isExecuting}
                          onEdit={() => setEditingId(period.id)}
                          onDelete={() =>
                            remove.execute({ clientId, periodId: period.id })
                          }
                        />
                      </ItemActions>
                    </Item>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-col gap-3 border-t pt-4">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {hasPeriods ? "Add another period" : "Add a period"}
            </p>
            <PeriodForm clientId={clientId} legend={legend} />
          </div>
        </>
      ) : null}
    </div>
  );
}
