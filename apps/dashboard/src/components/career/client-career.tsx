"use client";

import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import { PlusIcon, TrophyIcon, TreeStructureIcon } from "@phosphor-icons/react";
import {
  currentEntryId,
  latestSeasonIds,
  sortAwardsByYear,
  splitLeagues,
} from "@dtm/database/career";

import {
  addAwardAction,
  addCareerEntryAction,
  removeAwardAction,
  removeCareerEntryAction,
  setCurrentCareerEntryAction,
  updateAwardAction,
  updateCareerEntryAction,
} from "@/actions/clients/career";
import { NationalTeams } from "@/components/career/national-teams";
import { ProfileSection } from "@/components/clients/editor-layout";
import { RowMenu } from "@/components/form/row-menu";
import SelectField from "@/components/form/select-field";
import SubmitButton from "@/components/form/submit-button";
import LeaguesField from "@/components/form/leagues-field";
import TextField from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  addCareerEntryFormSchema,
  updateAwardSchema,
  updateCareerEntrySchema,
} from "@/lib/validation/career";
import type { Award, CareerEntry } from "@/utils/career";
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
          <TextField name="season" label="Season or range" placeholder="2026/2027 or 2024-2026" disabled={save.isExecuting} />
          <TextField name="club" label="Club" placeholder="Club name" disabled={save.isExecuting} />
          <LeaguesField name="league" label="Leagues (optional)" placeholder="League" disabled={save.isExecuting} />
          <TextField name="country" label="Country (optional)" placeholder="Country" disabled={save.isExecuting} />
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
          <SelectField name="kind" label="Type" options={AWARD_KINDS} disabled={save.isExecuting} />
          <TextField name="title" label="Title" placeholder="Award name" disabled={save.isExecuting} />
          <TextField name="detail" label="Club · league (optional)" placeholder="Club name - League" disabled={save.isExecuting} />
          <TextField name="year" label="Year (optional)" placeholder="2026" disabled={save.isExecuting} />
        </div>
        <EditActions isExecuting={save.isExecuting} onCancel={onDone} />
      </form>
    </FormProvider>
  );
}

function CareerCard({
  clientId,
  career,
  number,
  nationalTeams,
}: {
  clientId: string;
  career: CareerEntry[];
  number: number;
  nationalTeams?: NationalTeamPeriod[];
}) {
  const router = useRouter();
  const empty = {
    clientId,
    season: "",
    club: "",
    league: "",
    country: "",
    makeCurrent: false,
  };
  const methods = useForm<z.input<typeof addCareerEntryFormSchema>>({
    resolver: zodResolver(addCareerEntryFormSchema),
    defaultValues: empty,
  });

  const add = useAction(addCareerEntryAction, {
    onSuccess: () => {
      methods.reset(empty);
      router.refresh();
    },
    onError: (result) => {
      onServerError(result);
      // "Club added, but ...": the club was saved, so show it.
      router.refresh();
    },
  });
  const remove = useAction(removeCareerEntryAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const setCurrent = useAction(setCurrentCareerEntryAction, {
    onSuccess: () => router.refresh(),
    onError: onServerError,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  // Staff picks the current team among the clubs of the latest season, or none.
  const latest = latestSeasonIds(career);
  const currentId = currentEntryId(career);
  const latestEntries = career.filter((entry) => latest.has(entry.id));
  const olderEntries = career.filter((entry) => !latest.has(entry.id));

  const row = (entry: CareerEntry, pickable: boolean) =>
    editingId === entry.id ? (
      <CareerEntryEditor
        clientId={clientId}
        entry={entry}
        onDone={() => setEditingId(null)}
      />
    ) : (
      <Item variant="muted" className={pickable ? "bg-card items-center" : "items-center"}>
        {pickable ? (
          <input
            type="radio"
            name={`current-${clientId}`}
            aria-label={`${entry.club} is the current team`}
            className="accent-primary size-4 shrink-0 cursor-pointer"
            checked={entry.id === currentId}
            disabled={setCurrent.isExecuting}
            onChange={() => setCurrent.execute({ clientId, entryId: entry.id })}
          />
        ) : null}
        <ItemContent className="min-w-0">
          <ItemTitle>
            {entry.season} · {entry.club}
            {entry.id === currentId ? (
              <span className="bg-primary text-primary-foreground ml-2 px-1.5 py-px text-[11px] font-medium">
                Current
              </span>
            ) : null}
          </ItemTitle>
          <ItemDescription>
            {[...splitLeagues(entry.league), entry.country].filter(Boolean).join(" · ") ||
              "No league or country"}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <RowMenu
            label={entry.club}
            busy={remove.isExecuting}
            onEdit={() => setEditingId(entry.id)}
            onDelete={() => remove.execute({ clientId, entryId: entry.id })}
          />
        </ItemActions>
      </Item>
    );

  return (
    <ProfileSection
      id="career"
      number={number}
      title="Career"
      icon={<TreeStructureIcon />}
      description="Clubs and seasons, in any order: the profile sorts them by season, newest first. A season can be a range, such as 2020-2025. Pick the current team among the clubs of the latest season, or None if the player is not at a club: only the picked one shows as Current on the profile."
    >
      <div className="flex flex-col gap-4">
        {nationalTeams ? (
          <NationalTeams clientId={clientId} periods={nationalTeams} />
        ) : null}
        {latestEntries.length > 0 ? (
          <div className="border-primary/40 bg-secondary/40 flex flex-col gap-2 border p-3">
            <p className="text-primary text-xs font-semibold tracking-wide uppercase">
              Latest season · {latestEntries[0]!.season} — current team
            </p>
            <ul className="flex flex-col gap-2">
              {latestEntries.map((entry) => (
                <li key={entry.id}>{row(entry, true)}</li>
              ))}
              <li>
                <label className="border-input text-muted-foreground flex cursor-pointer items-center gap-3 border border-dashed px-3.5 py-3 text-sm">
                  <input
                    type="radio"
                    name={`current-${clientId}`}
                    className="accent-primary size-4 shrink-0 cursor-pointer"
                    checked={currentId === null}
                    disabled={setCurrent.isExecuting}
                    onChange={() => setCurrent.execute({ clientId, entryId: null })}
                  />
                  None — not at a club right now
                </label>
              </li>
            </ul>
          </div>
        ) : null}
        {olderEntries.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {olderEntries.map((entry) => (
              <li key={entry.id}>{row(entry, false)}</li>
            ))}
          </ul>
        ) : null}
        {career.length > 0 ? <Separator /> : null}
        <FormProvider {...methods}>
          <form
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((values) => add.executeAsync(values))}
            noValidate
          >
            <input type="hidden" {...methods.register("clientId")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="season" label="Season or range" placeholder="2026/2027 or 2024-2026" disabled={add.isExecuting} />
              <TextField name="club" label="Club" placeholder="Club name" disabled={add.isExecuting} />
              <LeaguesField name="league" label="Leagues (optional)" placeholder="League" disabled={add.isExecuting} />
              <TextField name="country" label="Country (optional)" placeholder="Country" disabled={add.isExecuting} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Controller
                name="makeCurrent"
                control={methods.control}
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`make-current-${clientId}`}
                      checked={field.value === true}
                      disabled={add.isExecuting}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                    <Label htmlFor={`make-current-${clientId}`} className="text-sm">
                      Set as current team
                    </Label>
                  </div>
                )}
              />
              <SubmitButton label="Add club" icon={<PlusIcon />} isExecuting={add.isExecuting} />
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
  const empty = { clientId, title: "", detail: "", year: "", kind: "team" as const };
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
                        {[award.kind === "individual" ? "Individual award" : "Team title", award.detail]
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
            onSubmit={methods.handleSubmit((values) => add.executeAsync(values))}
            noValidate
          >
            <input type="hidden" {...methods.register("clientId")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField name="kind" label="Type" options={AWARD_KINDS} disabled={add.isExecuting} />
              <TextField name="title" label="Title" placeholder="Award name" disabled={add.isExecuting} />
              <TextField name="detail" label="Club · league (optional)" placeholder="Club name - League" disabled={add.isExecuting} />
              <TextField name="year" label="Year (optional)" placeholder="2026" disabled={add.isExecuting} />
            </div>
            <div>
              <SubmitButton label="Add award" icon={<PlusIcon />} isExecuting={add.isExecuting} />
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
}: {
  clientId: string;
  career: CareerEntry[];
  awards: Award[];
  /** Players only: their national team stints, shown at the top of Career. */
  nationalTeams?: NationalTeamPeriod[];
  /** Section number of Career in the editor; Titles follows it. */
  firstNumber: number;
}) {
  return (
    <div className="grid gap-6 2xl:grid-cols-2">
      <CareerCard
        clientId={clientId}
        career={career}
        number={firstNumber}
        nationalTeams={nationalTeams}
      />
      <AwardsCard clientId={clientId} awards={awards} number={firstNumber + 1} />
    </div>
  );
}
