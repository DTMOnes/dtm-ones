"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { endNationalTeamAction } from "@/actions/clients/career";
import { Flag } from "@/components/career/national-teams";
import { ListRowAvatar } from "@/components/page/page-frame";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { NATIONAL_TEAM_COUNTRIES } from "@/config/national-team-countries";
import { clientDisplayName } from "@/utils/clients";
import {
  nationalTeamYears,
  type CurrentNationalTeamRow,
} from "@/utils/national-teams";

const countryName = new Map(
  NATIONAL_TEAM_COUNTRIES.map((country) => [country.code, country.name]),
);

export function CurrentNationalTeamList({
  periods,
}: {
  periods: CurrentNationalTeamRow[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-sm">
        {periods.length === 1
          ? "1 Client plays for a national team now."
          : `${periods.length} Clients play for a national team now.`}
      </p>
      <ul className="flex flex-col gap-2">
        {periods.map((period) => (
          <li key={period.id}>
            <PeriodRow period={period} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PeriodRow({ period }: { period: CurrentNationalTeamRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [toYear, setToYear] = useState(String(new Date().getFullYear()));
  const name = clientDisplayName(period.kind, period.name);
  const country = countryName.get(period.countryCode) ?? period.countryCode;

  const end = useAction(endNationalTeamAction, {
    onSuccess: () => {
      toast.success(`${name}: period with ${period.team} ended.`);
      setOpen(false);
      router.refresh();
    },
  });
  const error =
    end.result.validationErrors?.toYear?._errors?.[0] ??
    end.result.serverError?.message;

  return (
    <Item variant="muted" className="items-center">
      <ListRowAvatar name={period.name} />
      <ItemContent className="min-w-0">
        <ItemTitle>
          <Link
            href={`/clients/${period.clientId}`}
            className="hover:underline"
          >
            {name}
          </Link>
        </ItemTitle>
        <ItemDescription className="line-clamp-none">
          <Flag
            code={period.countryCode}
            className="mr-1.5 inline-block -translate-y-[1.5px] align-middle"
          />
          {[
            period.team,
            country === period.team ? null : country,
            nationalTeamYears(period),
          ]
            .filter(Boolean)
            .join(" · ")}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            if (end.isExecuting) return;
            // Each time it opens: this year again, no error from last time.
            if (next) {
              setToYear(String(new Date().getFullYear()));
              end.reset();
            }
            setOpen(next);
          }}
        >
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              End period
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <form
              className="contents"
              onSubmit={(event) => {
                event.preventDefault();
                if (end.isExecuting) return;
                end.execute({ periodId: period.id, toYear });
              }}
            >
              <AlertDialogHeader>
                <AlertDialogTitle>End period</AlertDialogTitle>
                <AlertDialogDescription>
                  {name} with {period.team}, since {period.fromYear}. It will
                  show as {period.fromYear} – {toYear || "…"} instead of
                  Present.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor={`end-${period.id}`}>End year</FieldLabel>
                <Input
                  id={`end-${period.id}`}
                  inputMode="numeric"
                  maxLength={4}
                  value={toYear}
                  onChange={(event) => setToYear(event.target.value)}
                  aria-invalid={error ? true : undefined}
                />
                {error ? <FieldError>{error}</FieldError> : null}
              </Field>
              <AlertDialogFooter>
                <AlertDialogCancel type="button" disabled={end.isExecuting}>
                  Keep it ongoing
                </AlertDialogCancel>
                <Button type="submit" disabled={end.isExecuting}>
                  End period
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </ItemActions>
    </Item>
  );
}
