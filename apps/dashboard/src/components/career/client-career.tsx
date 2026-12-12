"use client";

import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import { PlusIcon, TrophyIcon, TreeStructureIcon } from "@phosphor-icons/react";
import { Switch } from "radix-ui";
import { sortAwardsByYear, splitLeagues } from "@dtm/database/career";

import {
  addAwardAction,
  addCareerEntryAction,
  moveLastClubAction,
  removeAwardAction,
  removeCareerEntryAction,
  saveLastClubAction,
  updateAwardAction,
  updateCareerEntryAction,
} from "@/actions/clients/career";
import {
  CareerLeaguesField,
  CareerSuggestionsContext,
  ClubField,
  TitleField,
} from "@/components/career/suggested-fields";
import { NationalTeams } from "@/components/career/national-teams";
import { ProfileSection } from "@/components/clients/editor-layout";
import { RowMenu } from "@/components/form/row-menu";
import SelectField from "@/components/form/select-field";
import SubmitButton from "@/components/form/submit-button";
import TextField from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import {
  addAwardSchema,
  addCareerEntrySchema,
  saveLastClubSchema,
  updateAwardSchema,
  updateCareerEntrySchema,
} from "@/lib/validation/career";
import type { Award, CareerEntry } from "@/utils/career";
import type { CareerSuggestions } from "@/utils/career-suggestions";
import { seasonChars } from "@/utils/date-input";
import type { NationalTeamPeriod } from "@/utils/national-teams";

const AWARD_KINDS = [
  { id: "team", name: "Team title (trophy)" },
  { id: "individual", name: "Individual award (star)" },
];

function onServerError({
  error,
}: {
  error: { serverError?: { message: string } };
}) {
  if (error.serverError) {
    toast.error(error.serverError.message);
  }
}

function EditActions({
  isExecuting,
  onCancel,
}: {
  isExecuting: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <SubmitButton label="Save" isExecuting={isExecuting} />
      <Button
        type="button"
        variant="outline"
        disabled={isExecuting}
        onClick={onCancel}
      >
        Cancel
      </Button>
    </div>
  );
}

/** A career row in edit mode: the same fields as "Add club", prefilled. */
function CareerEntryEditor({
  clientId,
  entry,
  onDone,
}: {
  clientId: string;
  entry: CareerEntry;
  onDone: () => void;
}) {
  const router = useRouter();
  const methods = useForm<z.input<typeof updateCareerEntrySchema>>({
    resolver: zodResolver(updateCareerEntrySchema),
    defaultValues: {
      clientId,
      entryId: entry.id,
      season: entry.season,
      club: entry.club,
      league: entry.league ?? "",
      country: entry.country ?? "",
    },
  });
  const save = useAction(updateCareerEntryAction, {
    onSuccess: () => {
      onDone();
      router.refresh();
    },
    onError: onServerError,
  });

  return (
    <FormProvider {...methods}>
      <form
        className="border-primary/40 bg-card flex flex-col gap-4 border p-4"
        onSubmit={methods.handleSubmit((values) => save.executeAsync(values))}
        noValidate
      >
        <input type="hidden" {...methods.register("clientId")} />
        <input type="hidden" {...methods.register("entryId")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="season"
            label="Season or range"
            placeholder="2026/2027 or 2024-2026"
            format={seasonChars}
            disabled={save.isExecuting}
          />
          <ClubField disabled={save.isExecuting} />
          <CareerLeaguesField disabled={save.isExecuting} />
          <TextField
            name="country"
            label="Country (optional)"
            placeholder="Country"
            disabled={save.isExecuting}
          />
        </div>
        <EditActions isExecuting={save.isExecuting} onCancel={onDone} />
      </form>
    </FormProvider>
  );
}

/** An award row in edit mode: the same fields as "Add award", prefilled. */
function AwardEditor({
  clientId,
  award,
  onDone,
}: {
  clientId: string;
  award: Award;
  onDone: () => void;
}) {
  const router = useRouter();
  const methods = useForm<z.input<typeof updateAwardSchema>>({
    resolver: zodResolver(updateAwardSchema),
    defaultValues: {
      clientId,
      awardId: award.id,
      kind: award.kind,
      title: award.title,
      detail: award.detail ?? "",
      year: award.year ?? "",
    },
  });
  const save = useAction(updateAwardAction, {
    onSuccess: () => {
      onDone();
      router.refresh();
    },
    onError: onServerError,
  });

  return (
    <FormProvider {...methods}>
      <form
        className="border-primary/40 bg-card flex flex-col gap-4 border p-4"
        onSubmit={methods.handleSubmit((values) => save.executeAsync(values))}
        noValidate
      >
        <input type="hidden" {...methods.register("clientId")} />
        <input type="hidden" {...methods.register("awardId")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            name="kind"
            label="Type"
            options={AWARD_KINDS}
            disabled={save.isExecuting}
          />
          <TitleField disabled={save.isExecuting} />
          <TextField
            name="detail"
            label="Club · league (optional)"
            placeholder="Club name - League"
            disabled={save.isExecuting}
          />
          <TextField
            name="year"
            label="Year (optional)"
            placeholder="2026"
            disabled={save.isExecuting}
          />
        </div>
        <EditActions isExecuting={save.isExecuting} onCancel={onDone} />
      </form>
    </FormProvider>
  );
}

/**
 * The Last club: where the player plays now (Current on) or played last (off). It
 * fills the roster card's Team and League and the profile's top tags.
 */
function LastClubForm({
  clientId,
  entry,
  legend,
}: {
  clientId: string;
  entry: CareerEntry | undefined;
  /** A Legend is retired: no Current switch, always off. */
  legend: boolean;
}) {
  const router = useRouter();
  const methods = useForm<z.input<typeof saveLastClubSchema>>({
    resolver: zodResolver(saveLastClubSchema),
    defaultValues: {
      clientId,
      season: entry?.season ?? "",
      club: entry?.club ?? "",
      league: entry?.league ?? "",
      country: entry?.country ?? "",
      isCurrent: legend ? false : (entry?.isCurrent ?? true),
    },
  });
  const save = useAction(saveLastClubAction, {
    onSuccess: () => {
      toast.success("Last club saved.");
      router.refresh();
    },
    onError: onServerError,
  });
  const move = useAction(moveLastClubAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const busy = save.isExecuting || move.isExecuting;

  return (
    <FormProvider {...methods}>
      <form
        className="border-primary/40 bg-secondary/40 flex flex-col gap-4 border p-4"
        onSubmit={methods.handleSubmit((values) => save.executeAsync(values))}
        noValidate
      >
        <input type="hidden" {...methods.register("clientId")} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">
            Last club
          </p>
          {legend ? null : (
            <Controller
              name="isCurrent"
              control={methods.control}
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor={`last-current-${clientId}`}
                    className="text-sm"
                  >
                    Current
                  </Label>
                  <Switch.Root
                    id={`last-current-${clientId}`}
                    checked={field.value === true}
                    disabled={busy}
                    onCheckedChange={field.onChange}
                    className="bg-input data-[state=checked]:bg-primary focus-visible:ring-ring/50 relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Switch.Thumb className="bg-background block size-4 translate-x-0.5 rounded-full shadow transition-transform data-[state=checked]:translate-x-[18px]" />
                  </Switch.Root>
                </div>
              )}
            />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="season"
            label="Season"
            placeholder="2026/2027"
            format={seasonChars}
            disabled={busy}
          />
          <ClubField disabled={busy} />
          <CareerLeaguesField disabled={busy} />
          <TextField
            name="country"
            label="Country (optional)"
            placeholder="Country"
            disabled={busy}
          />
        </div>
        {legend ? null : (
          <p className="text-muted-foreground text-xs">
            Current on: the profile shows Team and a Current tag. Off: the
            player left, and the card shows Last team.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton label="Save" isExecuting={save.isExecuting} />
          {entry ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => move.execute({ clientId })}
            >
              New club? Move this one to previous clubs
            </Button>
          ) : null}
        </div>
      </form>
    </FormProvider>
  );
}

function CareerCard({
  clientId,
  career,
  number,
  nationalTeams,
  legend,
}: {
  clientId: string;
  career: CareerEntry[];
  number: number;
  nationalTeams?: NationalTeamPeriod[];
  legend: boolean;
}) {
  const router = useRouter();
  const empty = { clientId, season: "", club: "", league: "", country: "" };
  const methods = useForm<z.input<typeof addCareerEntrySchema>>({
    resolver: zodResolver(addCareerEntrySchema),
    defaultValues: empty,
  });

  const add = useAction(addCareerEntryAction, {
    onSuccess: () => {
      methods.reset(empty);
      router.refresh();
    },
    onError: onServerError,
  });
  const remove = useAction(removeCareerEntryAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const last = career.find((entry) => entry.isLast);
  const previous = career.filter((entry) => !entry.isLast);

  return (
    <ProfileSection
      id="career"
      number={number}
      title="Career"
      icon={<TreeStructureIcon />}
      description="The Last club fills the roster card (Team and League) and the profile's top tags. Previous clubs go in any order: the profile sorts them by season, newest first. A season can be a range, such as 2020-2025."
    >
      <div className="flex flex-col gap-4">
        {nationalTeams ? (
          <NationalTeams
            clientId={clientId}
            periods={nationalTeams}
            legend={legend}
          />
        ) : null}
        {/* Remounts after "Move to previous clubs", so the form starts empty. */}
        <LastClubForm
          key={last?.id ?? "none"}
          clientId={clientId}
          entry={last}
          legend={legend}
        />
        <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Previous clubs
        </p>
        {previous.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {previous.map((entry) => (
              <li key={entry.id}>
                {editingId === entry.id ? (
                  <CareerEntryEditor
                    clientId={clientId}
                    entry={entry}
                    onDone={() => setEditingId(null)}
                  />
                ) : (
                  <Item variant="muted" className="items-center">
                    <ItemContent className="min-w-0">
                      <ItemTitle>
                        {entry.season} · {entry.club}
                      </ItemTitle>
                      <ItemDescription>
                        {[...splitLeagues(entry.league), entry.country]
                          .filter(Boolean)
                          .join(" · ") || "No league or country"}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <RowMenu
                        label={entry.club}
                        busy={remove.isExecuting}
                        onEdit={() => setEditingId(entry.id)}
                        onDelete={() =>
                          remove.execute({ clientId, entryId: entry.id })
                        }
                      />
                    </ItemActions>
                  </Item>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <FormProvider {...methods}>
          <form
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((values) =>
              add.executeAsync(values),
            )}
            noValidate
          >
            <input type="hidden" {...methods.register("clientId")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="season"
                label="Season or range"
                placeholder="2026/2027 or 2024-2026"
                format={seasonChars}
                disabled={add.isExecuting}
              />
              <ClubField disabled={add.isExecuting} />
              <CareerLeaguesField disabled={add.isExecuting} />
              <TextField
                name="country"
                label="Country (optional)"
                placeholder="Country"
                disabled={add.isExecuting}
              />
            </div>
            <div>
              <SubmitButton
                label="Add previous club"
                icon={<PlusIcon />}
                isExecuting={add.isExecuting}
              />
            </div>
          </form>
        </FormProvider>
      </div>
    </ProfileSection>
  );
}

function AwardsCard({
  clientId,
  awards,
  number,
}: {
  clientId: string;
  awards: Award[];
  number: number;
}) {
  const router = useRouter();
  const empty = {
    clientId,
    title: "",
    detail: "",
    year: "",
    kind: "team" as const,
  };
  const methods = useForm<z.input<typeof addAwardSchema>>({
    resolver: zodResolver(addAwardSchema),
    defaultValues: empty,
  });

  const add = useAction(addAwardAction, {
    onSuccess: () => {
      methods.reset(empty);
      router.refresh();
    },
    onError: onServerError,
  });
  const remove = useAction(removeAwardAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <ProfileSection
      id="awards"
      number={number}
      title="Titles & awards"
      icon={<TrophyIcon />}
      description="Shown on the profile newest year first (no year: last), only when there is at least one. Team titles get a trophy icon and individual awards a star."
    >
      <div className="flex flex-col gap-4">
        {awards.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {sortAwardsByYear(awards).map((award) => (
              <li key={award.id}>
                {editingId === award.id ? (
                  <AwardEditor
                    clientId={clientId}
                    award={award}
                    onDone={() => setEditingId(null)}
                  />
                ) : (
                  <Item variant="muted" className="items-center">
                    <ItemContent className="min-w-0">
                      <ItemTitle>
                        {award.title}
                        {award.year ? ` · ${award.year}` : ""}
                      </ItemTitle>
                      <ItemDescription>
                        {[
                          award.kind === "individual"
                            ? "Individual award"
                            : "Team title",
                          award.detail,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <RowMenu
                        label={award.title}
                        busy={remove.isExecuting}
                        onEdit={() => setEditingId(award.id)}
                        onDelete={() =>
                          remove.execute({ clientId, awardId: award.id })
                        }
                      />
                    </ItemActions>
                  </Item>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        {awards.length > 0 ? <Separator /> : null}
        <FormProvider {...methods}>
          <form
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((values) =>
              add.executeAsync(values),
            )}
            noValidate
          >
            <input type="hidden" {...methods.register("clientId")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                name="kind"
                label="Type"
                options={AWARD_KINDS}
                disabled={add.isExecuting}
              />
              <TitleField disabled={add.isExecuting} />
              <TextField
                name="detail"
                label="Club · league (optional)"
                placeholder="Club name - League"
                disabled={add.isExecuting}
              />
              <TextField
                name="year"
                label="Year (optional)"
                placeholder="2026"
                disabled={add.isExecuting}
              />
            </div>
            <div>
              <SubmitButton
                label="Add award"
                icon={<PlusIcon />}
                isExecuting={add.isExecuting}
              />
            </div>
          </form>
        </FormProvider>
      </div>
    </ProfileSection>
  );
}

export function ClientCareer({
  clientId,
  career,
  awards,
  firstNumber,
  nationalTeams,
  suggestions,
  legend = false,
}: {
  clientId: string;
  career: CareerEntry[];
  awards: Award[];
  /** Clubs already in any Career, suggested by the Club field. */
  suggestions: CareerSuggestions;
  /** Players only: their national team stints, shown at the top of Career. */
  nationalTeams?: NationalTeamPeriod[];
  /** Section number of Career in the editor; Titles follows it. */
  firstNumber: number;
  /** Legends: no Current switch on the Last club. */
  legend?: boolean;
}) {
  return (
    <CareerSuggestionsContext value={suggestions}>
      <div className="grid gap-6 2xl:grid-cols-2">
        <CareerCard
          clientId={clientId}
          career={career}
          number={firstNumber}
          nationalTeams={nationalTeams}
          legend={legend}
        />
        <AwardsCard
          clientId={clientId}
          awards={awards}
          number={firstNumber + 1}
        />
      </div>
    </CareerSuggestionsContext>
  );
}
