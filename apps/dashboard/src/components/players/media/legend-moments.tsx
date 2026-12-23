"use client";

import Image from "next/image";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  addLegendMomentAction,
  removeLegendMomentAction,
  reorderLegendMomentsAction,
  updateLegendMomentAction,
} from "@/actions/players/legendMoments";
import {
  readPlayerImage,
  uploadPlayerImage,
  uploadProblem,
} from "@/lib/blob-client";
import {
  SAVE_FAILED,
  toastFailedImages,
  type FailedImage,
} from "./failed-images";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { LegendMoment } from "@/types/player";
import { PLAYER_IMAGE_CONTENT_TYPES } from "@/utils/player-blob-path";
import { joinMomentCaption, splitMomentCaption } from "@/utils/moment-caption";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  FloppyDiskIcon,
  ImageSquareIcon,
  InfoIcon,
  TrashIcon,
} from "@phosphor-icons/react";

function showError({
  error,
}: {
  error: { serverError?: { message: string } };
}) {
  if (error.serverError) toast.error(error.serverError.message);
}

/** A Legend's Moments: image, title and description; a row each on the profile. */
export function LegendMoments({
  clientId,
  moments,
}: {
  clientId: string;
  moments: LegendMoment[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const add = useAction(addLegendMomentAction, { onError: showError });
  const reorder = useAction(reorderLegendMomentsAction, {
    onSuccess: () => router.refresh(),
    onError: showError,
  });

  const busy = uploading || add.isExecuting || reorder.isExecuting;

  async function onFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    let saved = 0;
    const failed: FailedImage[] = [];
    try {
      for (const file of [...fileList]) {
        const image = await readPlayerImage(file);
        if ("problem" in image) {
          failed.push({ name: file.name, problem: image.problem });
          continue;
        }
        try {
          const blob = await uploadPlayerImage(
            "player",
            clientId,
            "moments",
            file,
            image.contentType,
          );
          const result = await add.executeAsync({
            clientId,
            url: blob.url,
            pathname: blob.pathname,
          });
          if (result?.data?.ok) saved += 1;
          // A server error already shows its own message.
          else if (!result?.serverError) {
            failed.push({ name: file.name, problem: SAVE_FAILED });
          }
        } catch (error) {
          failed.push({ name: file.name, problem: uploadProblem(error) });
        }
      }
      if (saved > 0) {
        toast.success(
          saved === 1
            ? "Moment added. Write its text and save."
            : `${saved} Moments added. Write their text and save.`,
        );
        router.refresh();
      }
      toastFailedImages(failed);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(index: number, by: -1 | 1) {
    const ids = moments.map((moment) => moment.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id!);
    void reorder.executeAsync({ clientId, momentIds: ids });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Moments</CardTitle>
        <CardDescription>
          An image with a title and a description, as many as you like. On the
          profile each one is a row with its title that opens to the image and
          the description.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <input
          ref={inputRef}
          type="file"
          accept={PLAYER_IMAGE_CONTENT_TYPES.join(",")}
          multiple
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            void onFiles(event.target.files);
          }}
        />
        {moments.length === 0 ? (
          <Empty className="min-h-36 border border-dashed py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImageSquareIcon />
              </EmptyMedia>
              <EmptyTitle>No Moments yet</EmptyTitle>
              <EmptyDescription>
                Add an image, then write its text. Moments are optional.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ol className="flex flex-col gap-4">
            {moments.map((moment, index) => (
              <MomentRow
                key={moment.id}
                clientId={clientId}
                moment={moment}
                number={index + 1}
                disabled={busy}
                onUp={index > 0 ? () => move(index, -1) : undefined}
                onDown={
                  index < moments.length - 1 ? () => move(index, 1) : undefined
                }
              />
            ))}
          </ol>
        )}
        <FieldDescription className="text-muted-foreground flex items-center gap-1 text-sm">
          <InfoIcon />
          <span>Supported JPEG, PNG, or WebP. Max size 5 MB.</span>
        </FieldDescription>
      </CardContent>
      <CardFooter>
        <Button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {uploading || add.isExecuting ? (
            <Spinner />
          ) : (
            <>
              <ImageSquareIcon />
              Add Moment
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

function MomentRow({
  clientId,
  moment,
  number,
  disabled,
  onUp,
  onDown,
}: {
  clientId: string;
  moment: LegendMoment;
  number: number;
  disabled: boolean;
  onUp?: () => void;
  onDown?: () => void;
}) {
  const router = useRouter();
  const saved = splitMomentCaption(moment.caption);
  const [title, setTitle] = useState(saved.title);
  const [description, setDescription] = useState(saved.description);
  const dirty =
    joinMomentCaption(title, description) !==
    joinMomentCaption(saved.title, saved.description);
  const needsTitle = !title.trim() && Boolean(description.trim());

  const save = useAction(updateLegendMomentAction, {
    onSuccess: () => {
      toast.success("Moment saved.");
      router.refresh();
    },
    onError: showError,
  });
  const remove = useAction(removeLegendMomentAction, {
    onSuccess: () => {
      toast.success("Moment removed.");
      router.refresh();
    },
    onError: showError,
  });
  const busy = disabled || save.isExecuting || remove.isExecuting;

  return (
    <li className="grid gap-4 rounded-lg p-3 ring-1 ring-foreground/10 sm:grid-cols-[160px_minmax(0,1fr)]">
      <div className="relative">
        <Image
          src={moment.imageUrl}
          alt=""
          width={320}
          height={320}
          className="aspect-square w-full rounded-md object-cover"
        />
        <span className="bg-background/90 absolute top-2 left-2 rounded px-1.5 text-xs font-medium">
          {number}
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title"
          maxLength={120}
          disabled={busy}
          aria-label={`Title of Moment ${number}`}
          aria-invalid={needsTitle || undefined}
        />
        <Textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What happened in this picture."
          rows={4}
          maxLength={2000}
          disabled={busy}
          aria-label={`Description of Moment ${number}`}
        />
        {needsTitle ? (
          <p className="text-destructive text-sm">
            Write a title for this description.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={busy || !dirty || needsTitle}
            onClick={() => {
              void save.executeAsync({
                clientId,
                momentId: moment.id,
                title,
                description,
              });
            }}
          >
            {save.isExecuting ? <Spinner /> : <FloppyDiskIcon />}
            Save text
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            disabled={busy || !onUp}
            aria-label={`Move Moment ${number} up`}
            onClick={onUp}
          >
            <ArrowUpIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            disabled={busy || !onDown}
            aria-label={`Move Moment ${number} down`}
            onClick={onDown}
          >
            <ArrowDownIcon />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            className="ml-auto"
            disabled={busy}
            onClick={() => {
              void remove.executeAsync({ clientId, momentId: moment.id });
            }}
          >
            {remove.isExecuting ? <Spinner /> : <TrashIcon />}
            Remove
          </Button>
        </div>
      </div>
    </li>
  );
}
