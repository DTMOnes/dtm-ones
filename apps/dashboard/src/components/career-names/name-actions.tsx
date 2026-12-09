"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import type { z } from "zod";

import { ArrowsMergeIcon, PencilSimpleIcon } from "@phosphor-icons/react";

import { renameNameAction } from "@/actions/career-names/renameName";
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
import { renameNameSchema, type NameKind } from "@/lib/validation/career-names";
import { clubKey, matchSuggestions } from "@/utils/career-suggestions";
import type { SavedName } from "@/utils/career-names";

type FormValues = z.infer<typeof renameNameSchema>;

/** Where each kind of name is saved, for the dialogs. */
const SAVED_IN: Record<NameKind, string> = {
  club: "Career",
  league: "Career",
  title: "titles",
};

function useRenameName(kind: NameKind, onDone: () => void) {
  const router = useRouter();
  return useAction(renameNameAction, {
    onSuccess: ({ data, input }) => {
      const changed = data?.changed ?? 0;
      const what =
        kind === "title"
          ? changed === 1
            ? "title"
            : "titles"
          : changed === 1
            ? "Career entry"
            : "Career entries";
      toast.success(`${changed} ${what} now say "${input.to}".`);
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

/** Rename one name; typing a name already saved merges the two. */
export function RenameNameDialog({
  kind,
  item,
  names,
}: {
  kind: NameKind;
  item: SavedName;
  names: SavedName[];
}) {
  const [open, setOpen] = useState(false);
  const methods = useForm<FormValues>({
    resolver: zodResolver(renameNameSchema),
    defaultValues: { kind, from: [item.name], to: item.name },
  });
  const { executeAsync, isExecuting } = useRenameName(kind, () =>
    setOpen(false),
  );

  useEffect(() => {
    if (!open) methods.reset();
  }, [open, methods]);

  const typed = useWatch({ control: methods.control, name: "to" }) ?? "";
  const target = names.find(
    (other) =>
      other.name !== item.name && clubKey(other.name) === clubKey(typed),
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
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>
            Saved in the {SAVED_IN[kind]} of {clientsLabel(item.clients)}. Type
            the right name, or pick one already saved to merge them into one.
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
                placeholder="Name"
                disabled={isExecuting}
                suggestions={(value) =>
                  matchSuggestions(
                    names.map((other) => ({
                      value: other.name,
                      hint: clientsLabel(other.clients),
                    })),
                    value,
                    [item.name],
                  )
                }
              />
            </FieldGroup>
            {target ? (
              <p className="text-primary text-sm">
                &ldquo;{target.name}&rdquo; is already saved (
                {clientsLabel(target.clients)}): the two will become one.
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

/** Merges every other spelling into this one, after a confirm. */
export function KeepNameButton({
  kind,
  keep,
  others,
}: {
  kind: NameKind;
  keep: SavedName;
  others: SavedName[];
}) {
  const [open, setOpen] = useState(false);
  const { executeAsync, isExecuting } = useRenameName(kind, () =>
    setOpen(false),
  );
  const names = others.map((other) => `“${other.name}”`).join(", ");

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
          <AlertDialogTitle>Merge into “{keep.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything saved as {names} will say “{keep.name}”, on the dashboard
            and on the website.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isExecuting}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={isExecuting}
            onClick={() =>
              executeAsync({
                kind,
                from: others.map((other) => other.name),
                to: keep.name,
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
