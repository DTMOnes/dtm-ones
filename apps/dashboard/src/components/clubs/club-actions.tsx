"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import { ArrowsMergeIcon, PencilSimpleIcon } from "@phosphor-icons/react";

import { renameClubAction } from "@/actions/clubs/renameClub";
import SubmitButton from "@/components/form/submit-button";
import { SuggestField } from "@/components/form/suggest-field";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { renameClubSchema } from "@/lib/validation/clubs";
import { clubKey, matchSuggestions } from "@/utils/career-suggestions";
import type { SavedClub } from "@/utils/clubs";

type FormValues = z.infer<typeof renameClubSchema>;

function useRenameClub(onDone: () => void) {
  const router = useRouter();
  return useAction(renameClubAction, {
    onSuccess: ({ data, input }) => {
      const entries = data?.entries ?? 0;
      toast.success(
        `${entries} Career ${entries === 1 ? "entry" : "entries"} now say "${input.to}".`,
      );
      onDone();
      router.refresh();
    },
    onError: ({ error }) => {
      if (error.serverError) toast.error(error.serverError.message);
    },
  });
}

const clientsLabel = (clients: number) =>
  `${clients} ${clients === 1 ? "Client" : "Clients"}`;

/** Rename one club; typing a club already saved merges the two. */
export function RenameClubDialog({
  club,
  clubs,
}: {
  club: SavedClub;
  clubs: SavedClub[];
}) {
  const [open, setOpen] = useState(false);
  const methods = useForm<FormValues>({
    resolver: zodResolver(renameClubSchema),
    defaultValues: { from: [club.club], to: club.club },
  });
  const { executeAsync, isExecuting } = useRenameClub(() => setOpen(false));

  useEffect(() => {
    if (!open) methods.reset();
  }, [open, methods]);

  const typed = useWatch({ control: methods.control, name: "to" }) ?? "";
  const target = clubs.find(
    (other) =>
      other.club !== club.club && clubKey(other.club) === clubKey(typed),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <PencilSimpleIcon />
          Rename or merge
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!isExecuting}>
        <DialogHeader>
          <DialogTitle>{club.club}</DialogTitle>
          <DialogDescription>
            Saved in the Career of {clientsLabel(club.clients)}. Type the right
            name, or pick a club already saved to merge them into one.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit((values) => executeAsync(values))}
            className="flex flex-col gap-4"
            noValidate
          >
            <FieldGroup>
              <SuggestField
                name="to"
                label="Name"
                placeholder="Club name"
                disabled={isExecuting}
                suggestions={(value) =>
                  matchSuggestions(
                    clubs.map((other) => ({
                      value: other.club,
                      hint: clientsLabel(other.clients),
                    })),
                    value,
                    [club.club],
                  )
                }
              />
            </FieldGroup>
            {target ? (
              <p className="text-primary text-sm">
                &ldquo;{target.club}&rdquo; is already saved (
                {clientsLabel(target.clients)}): the two will become one club.
              </p>
            ) : null}
            <DialogFooter className="gap-2 border-t pt-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="flex-1 sm:flex-initial"
                disabled={isExecuting}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <div className="flex-1 sm:flex-initial">
                <SubmitButton
                  label={target ? "Merge" : "Save name"}
                  isExecuting={isExecuting}
                  icon={target ? <ArrowsMergeIcon /> : <PencilSimpleIcon />}
                />
              </div>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

/** Merges every other spelling of a club into this one, after a confirm. */
export function KeepNameButton({
  keep,
  others,
}: {
  keep: SavedClub;
  others: SavedClub[];
}) {
  const [open, setOpen] = useState(false);
  const { executeAsync, isExecuting } = useRenameClub(() => setOpen(false));
  const names = others.map((other) => `“${other.club}”`).join(", ");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isExecuting) setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <ArrowsMergeIcon />
          Keep this name
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Merge into “{keep.club}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Every Career entry saved as {names} will say “{keep.club}”, on the
            dashboard and on the website.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isExecuting}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={isExecuting}
            onClick={() =>
              executeAsync({
                from: others.map((other) => other.club),
                to: keep.club,
              })
            }
          >
            <ArrowsMergeIcon />
            {isExecuting ? "Merging..." : "Merge"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
