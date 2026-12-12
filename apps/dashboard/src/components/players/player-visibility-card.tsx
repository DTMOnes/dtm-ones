"use client";

import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

import {
  CheckCircleIcon,
  CircleIcon,
  EyeSlashIcon,
  GlobeSimpleIcon,
} from "@phosphor-icons/react";

import {
  setPlayerDtmArgentinaAction,
  setPlayerVisibilityAction,
} from "@/actions/players/setPlayerVisibility";
import { ProfileSection } from "@/components/clients/editor-layout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { PlayerDetail } from "@/types/player";

function RequirementList({
  heading,
  checks,
  mediaHref,
  muted = false,
}: {
  heading: string;
  checks: Array<{ label: string; met: boolean }>;
  mediaHref: string;
  muted?: boolean;
}) {
  if (checks.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p
        className={
          muted
            ? "text-muted-foreground text-sm font-medium"
            : "text-sm font-medium"
        }
      >
        {heading}
      </p>
      <ul className="flex flex-col gap-2">
        {checks.map((check) => (
          <li key={check.label} className="flex items-start gap-2 text-sm">
            {check.met ? (
              <CheckCircleIcon
                aria-hidden
                className="text-muted-foreground mt-0.5 size-4 shrink-0"
              />
            ) : (
              <CircleIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            )}
            <span className={muted ? "text-muted-foreground" : "font-medium"}>
              {(check.label === "Presentation image" ||
                check.label === "Gallery image" ||
                check.label === "Video") &&
              !check.met ? (
                <Link href={mediaHref} className="underline underline-offset-2">
                  {check.label}
                </Link>
              ) : (
                check.label
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PlayerVisibilityCard({
  player,
  checks,
  number,
}: {
  player: PlayerDetail;
  checks: Array<{ label: string; met: boolean }>;
  /** Section number in the editor. */
  number: number;
}) {
  const router = useRouter();
  const isPublic = player.visibility === "public";
  const nextVisibility = isPublic ? "private" : "public";
  const gaps = checks.filter((check) => !check.met);
  const legend = player.isLegend;
  const mediaHref = `/${legend ? "legends" : "clients"}/${player.id}?tab=media`;

  const { executeAsync, isExecuting } = useAction(setPlayerVisibilityAction, {
    onSuccess: () => {
      toast.success(
        `${legend ? "Legend" : "Player"} is now ${isPublic ? "private" : "public"}.`,
      );
      router.refresh();
    },
    onError: ({ error }) => {
      if (error.serverError) {
        toast.error(error.serverError.message);
      }
    },
  });

  const rosterTab = useAction(setPlayerDtmArgentinaAction, {
    onSuccess: ({ input }) => {
      toast.success(
        input.dtmArgentina
          ? "Player moved to DTM Argentina."
          : "Player moved to Worldwide.",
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
    <ProfileSection
      id="visibility"
      number={number}
      title={`Visibility · ${isPublic ? "Public" : "Private"}`}
      icon={<GlobeSimpleIcon />}
      description={
        legend
          ? "Does this legend show on the Legends page? Private means no, public means yes."
          : "Does this player show in the landing page? Private means no, public means yes."
      }
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {gaps.length > 0 ? (
          <RequirementList
            heading="Still needed"
            checks={gaps}
            mediaHref={mediaHref}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            This profile is complete. It can be public.
          </p>
        )}
        <RequirementList
          heading="Ready"
          checks={checks.filter((check) => check.met)}
          mediaHref={mediaHref}
          muted
        />
      </div>
      {legend ? null : (
        <fieldset className="mt-5 flex flex-col gap-2 border-t pt-4">
          <legend className="float-left mb-1 text-sm font-medium">
            Roster tab
          </legend>
          <p className="text-muted-foreground clear-left text-xs">
            Which tab of the landing&apos;s Roster shows this player. A DTM
            Argentina player shows only there, not in Worldwide.
          </p>
          {[
            { value: false, label: "Worldwide" },
            { value: true, label: "DTM Argentina" },
          ].map((option) => (
            <label
              key={option.label}
              className="flex w-fit cursor-pointer items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name={`roster-tab-${player.id}`}
                className="accent-primary size-4 cursor-pointer"
                checked={player.dtmArgentina === option.value}
                disabled={rosterTab.isExecuting}
                onChange={() =>
                  rosterTab.execute({
                    id: player.id,
                    dtmArgentina: option.value,
                  })
                }
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      )}
      <div className="mt-5 border-t pt-4">
        <Button
          type="button"
          disabled={isExecuting || (!isPublic && gaps.length > 0)}
          onClick={() => {
            void executeAsync({ id: player.id, visibility: nextVisibility });
          }}
        >
          {isExecuting ? (
            <Spinner />
          ) : isPublic ? (
            <>
              <EyeSlashIcon />
              Make private
            </>
          ) : (
            <>
              <GlobeSimpleIcon />
              Make public
            </>
          )}
        </Button>
      </div>
    </ProfileSection>
  );
}
