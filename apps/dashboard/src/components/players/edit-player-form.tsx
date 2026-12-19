"use client";

import { FormProvider, useForm, type Resolver } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import {
  ArrowCounterClockwiseIcon,
  BasketballIcon,
  ChartBarIcon,
  FloppyDiskIcon,
  IdentificationCardIcon,
  StarIcon,
  UserIcon,
} from "@phosphor-icons/react";

import { updatePlayerAction } from "@/actions/players/updatePlayer";
import { ProfileSection } from "@/components/clients/editor-layout";
import OptionsField from "@/components/form/options-field";
import TextareaField from "@/components/form/textarea-field";
import TextField from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CardStatsField } from "@/components/players/card-stats-field";
import { DEFAULT_CARD_STATS, type CardStatKey } from "@/config/card-stats";
import { updatePlayerSchema } from "@/lib/validation/players";
import type { PlayerDetail } from "@/types/player";
import { formatDateDigits, seasonChars } from "@/utils/date-input";
import { notSavedMessage } from "@/utils/form-errors";
import { eurobasketOptional } from "@/utils/roster-tab";

const STAT_FIELDS = [
  { key: "ppg", label: "PPG" },
  { key: "rpg", label: "RPG" },
  { key: "apg", label: "APG" },
  { key: "mpg", label: "MPG" },
  { key: "spg", label: "SPG" },
  { key: "bpg", label: "BPG" },
  { key: "fgPct", label: "FG%" },
  { key: "threePct", label: "3PT%" },
  { key: "ftPct", label: "FT%" },
] as const;

type StatKey = (typeof STAT_FIELDS)[number]["key"];

type FormValues = {
  id: string;
  name: string;
  nationality: string;
  heightCm: string;
  categoryId: string;
  eurobasketLink: string;
  birthDate: string;
  bio: string;
  strengths: string;
  instagramHashtag: string;
  seasonStats: { season: string } & Record<StatKey, string>;
  cardStats: CardStatKey[];
  /** Legends only (undefined on a Player, so nothing is sent). */
  dtmFrom?: string;
  dtmTo?: string;
  retiredYear?: string;
  legendHighlight?: string;
};

const yearText = (year: number | null) => (year == null ? "" : String(year));

function statValue(value: number | null | undefined): string {
  return value == null ? "" : String(value);
}

export function EditPlayerForm({
  player,
  categories,
}: {
  player: PlayerDetail;
  categories: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const legend = player.isLegend;
  // A Legend has one more section (3, Legend) before About, and no statistics.
  const shift = legend ? 1 : 0;

  const methods = useForm<
    FormValues,
    unknown,
    z.output<typeof updatePlayerSchema>
  >({
    resolver: zodResolver(updatePlayerSchema) as Resolver<
      FormValues,
      unknown,
      z.output<typeof updatePlayerSchema>
    >,
    defaultValues: {
      id: player.id,
      name: player.name ?? "",
      nationality: player.nationality ?? "",
      heightCm: player.heightCm == null ? "" : String(player.heightCm),
      categoryId: player.categoryId ?? "",
      eurobasketLink: player.eurobasketLink ?? "",
      // Stored YYYY-MM-DD, shown DD-MM-YYYY.
      birthDate: player.birthDate?.split("-").reverse().join("-") ?? "",
      bio: player.bio ?? "",
      strengths: (player.strengths ?? []).join("\n"),
      instagramHashtag: player.instagramHashtag ?? "",
      seasonStats: {
        season: player.seasonStats?.season ?? "",
        ...(Object.fromEntries(
          STAT_FIELDS.map(({ key }) => [
            key,
            statValue(player.seasonStats?.[key]),
          ]),
        ) as Record<StatKey, string>),
      },
      // What the card shows now: Staff's pick, else the default four.
      cardStats:
        player.cardStats.length > 0
          ? (player.cardStats as CardStatKey[])
          : DEFAULT_CARD_STATS,
      ...(legend
        ? {
            dtmFrom: yearText(player.dtmFrom),
            dtmTo: yearText(player.dtmTo),
            retiredYear: yearText(player.retiredYear),
            legendHighlight: player.legendHighlight ?? "",
          }
        : {}),
    },
  });

  const { executeAsync, isExecuting } = useAction(updatePlayerAction, {
    onSuccess: () => {
      toast.success(
        legend ? "Legend updated." : "Player updated successfully.",
      );
      router.refresh();
    },
    onError: ({ error }) => {
      if (error.serverError) {
        toast.error(error.serverError.message);
      }
    },
  });

  return (
    <FormProvider {...methods}>
      <form
        className="flex flex-col gap-6"
        onSubmit={methods.handleSubmit(
          (values) => executeAsync(values),
          // Never a silent no-op: say why nothing was saved.
          (errors) => toast.error(notSavedMessage(errors)),
        )}
        noValidate
      >
        <input type="hidden" {...methods.register("id")} />
        <div className="grid gap-6 2xl:grid-cols-2">
          <ProfileSection
            id="identity"
            number={1}
            title="Identity"
            icon={<IdentificationCardIcon />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="name"
                label="Name"
                placeholder="Full name"
                disabled={isExecuting}
              />
              <TextField
                name="nationality"
                label="Nationality"
                placeholder="Country"
                disabled={isExecuting}
              />
              <TextField
                name="birthDate"
                label="Birth date (DD-MM-YYYY)"
                placeholder="Numbers only: 28071997"
                disabled={isExecuting}
                format={formatDateDigits}
                inputMode="numeric"
              />
              <TextField
                name="heightCm"
                label="Height (cm)"
                placeholder="Height"
                disabled={isExecuting}
              />
            </div>
          </ProfileSection>
          <ProfileSection
            id="basketball"
            number={2}
            title="Basketball"
            icon={<BasketballIcon />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <OptionsField
                name="categoryId"
                label="Category"
                options={categories}
                emptyMessage="No categories created yet"
                disabled={isExecuting}
              />
              {legend ? null : (
                <TextField
                  name="eurobasketLink"
                  label={
                    eurobasketOptional(player)
                      ? "Eurobasket link (optional)"
                      : "Eurobasket link"
                  }
                  placeholder="https://basketball.eurobasket.com/..."
                  disabled={isExecuting}
                />
              )}
            </div>
          </ProfileSection>
        </div>
        {legend ? (
          <ProfileSection
            id="legend"
            number={3}
            title="Legend"
            icon={<StarIcon />}
            description="Years with DTM, retirement, and the highlight: one line under the name in the Legends list."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                name="dtmFrom"
                label="With DTM from"
                placeholder="2009"
                inputMode="numeric"
                disabled={isExecuting}
              />
              <TextField
                name="dtmTo"
                label="With DTM to"
                placeholder="2021"
                inputMode="numeric"
                disabled={isExecuting}
              />
              <TextField
                name="retiredYear"
                label="Retired (optional)"
                placeholder="2021"
                inputMode="numeric"
                disabled={isExecuting}
              />
            </div>
            <div className="mt-4">
              <TextField
                name="legendHighlight"
                label="Highlight (optional)"
                placeholder="5× LNB champion"
                disabled={isExecuting}
              />
            </div>
          </ProfileSection>
        ) : null}
        <ProfileSection
          id="about"
          number={3 + shift}
          title="About"
          icon={<UserIcon />}
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <TextareaField
              name="bio"
              label="About"
              placeholder={"Title\n\nDescription"}
              disabled={isExecuting}
            />
            <div className="flex flex-col gap-4">
              {/* A Legend's profile shows no Strengths. */}
              {legend ? null : (
                <TextareaField
                  name="strengths"
                  label="Strengths"
                  placeholder={"Scorer\nPlaymaker"}
                  description="One per line, up to 8."
                  disabled={isExecuting}
                />
              )}
              <TextField
                name="instagramHashtag"
                label="Instagram hashtag (for NEWS)"
                placeholder="NameLastname"
                disabled={isExecuting}
              />
            </div>
          </div>
        </ProfileSection>
        {/* A Legend's profile shows no statistics. */}
        {legend ? null : (
          <ProfileSection
            id="stats"
            number={4}
            title="Season statistics"
            icon={<ChartBarIcon />}
          >
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <TextField
                name="seasonStats.season"
                label="Season"
                placeholder="2025-26"
                format={seasonChars}
                disabled={isExecuting}
              />
              {STAT_FIELDS.map(({ key, label }) => (
                <TextField
                  key={key}
                  name={`seasonStats.${key}`}
                  label={label}
                  placeholder="0.0"
                  disabled={isExecuting}
                />
              ))}
            </div>
            <div className="mt-5 border-t pt-4">
              <CardStatsField name="cardStats" disabled={isExecuting} />
            </div>
          </ProfileSection>
        )}
        <div className="bg-card ring-foreground/10 sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-2 px-4 py-3 ring-1 shadow-[0_8px_24px_-12px_oklch(0_0_0/0.35)]">
          <p className="text-muted-foreground mr-auto text-sm">
            Sections 1 to 4 save together.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={isExecuting}
            onClick={() => methods.reset()}
          >
            <ArrowCounterClockwiseIcon />
            Reset
          </Button>
          <Button type="submit" disabled={isExecuting}>
            {isExecuting ? (
              <Spinner />
            ) : (
              <>
                <FloppyDiskIcon />
                Save profile
              </>
            )}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
