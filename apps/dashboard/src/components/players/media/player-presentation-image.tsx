"use client";

import Image from "next/image";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  clearAboutImageAction,
  clearPresentationImageAction,
  commitAboutImageAction,
  commitPresentationImageAction,
} from "@/actions/players/playerImages";
import {
  readPlayerImage,
  uploadPlayerImage,
  uploadProblem,
} from "@/lib/blob-client";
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
import { Spinner } from "@/components/ui/spinner";
import {
  PLAYER_IMAGE_CONTENT_TYPES,
  type ClientBlobKind,
} from "@/utils/player-blob-path";

import {
  ArrowsClockwiseIcon,
  ImageIcon,
  InfoIcon,
  TrashIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";

export function PlayerPresentationImage({
  clientId,
  kind,
  url,
  slot = "presentation",
}: {
  clientId: string;
  kind: ClientBlobKind;
  url: string | null;
  /** "about": a Legend's optional image beside the About text. */
  slot?: "presentation" | "about";
}) {
  const about = slot === "about";
  const label = about ? "About image" : "Presentation image";
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { executeAsync: commit, isExecuting: isCommitting } = useAction(
    about ? commitAboutImageAction : commitPresentationImageAction,
    {
      onSuccess: () => {
        toast.success(`${label} saved.`);
        router.refresh();
      },
      onError: ({ error }) => {
        if (error.serverError) {
          toast.error(error.serverError.message);
        }
      },
    },
  );

  const { executeAsync: clear, isExecuting: isClearing } = useAction(
    about ? clearAboutImageAction : clearPresentationImageAction,
    {
      onSuccess: () => {
        toast.success(`${label} removed.`);
        router.refresh();
      },
      onError: ({ error }) => {
        if (error.serverError) {
          toast.error(error.serverError.message);
        }
      },
    },
  );

  const busy = uploading || isCommitting || isClearing;

  async function onFile(file: File | undefined) {
    if (!file) {
      return;
    }

    setUploading(true);
    try {
      const image = await readPlayerImage(file);
      if ("problem" in image) {
        toast.error(`Could not use ${file.name}`, {
          description: image.problem,
        });
        return;
      }
      const blob = await uploadPlayerImage(
        kind,
        clientId,
        slot,
        file,
        image.contentType,
      );
      await commit({
        clientId,
        url: blob.url,
        pathname: blob.pathname,
      });
    } catch (error) {
      toast.error(`Could not upload ${file.name}`, {
        description: uploadProblem(error),
      });
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  const actions = (
    <div className="flex flex-wrap gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={PLAYER_IMAGE_CONTENT_TYPES.join(",")}
        className="sr-only"
        disabled={busy}
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
        }}
      />
      {url ? (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void clear({ clientId });
          }}
        >
          {isClearing ? (
            <Spinner />
          ) : (
            <>
              <TrashIcon />
              Remove
            </>
          )}
        </Button>
      ) : null}
      <Button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {uploading || isCommitting ? (
          <Spinner />
        ) : url ? (
          <>
            <ArrowsClockwiseIcon />
            Replace image
          </>
        ) : (
          <>
            <UploadSimpleIcon />
            Upload image
          </>
        )}
      </Button>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
        <CardDescription>
          {about
            ? "Optional. Shown beside the About text on the Legend's profile."
            : kind === "player"
              ? "This will be the first picture they see for the Player, the one displayed on the main roster grid."
              : "This is the presentation image for this Coach."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {url ? (
          <div className="bg-muted/30 w-fit rounded-lg p-2 ring-1 ring-foreground/10">
            <Image
              src={url}
              alt={label}
              width={352}
              height={469}
              className="aspect-[3/4] w-52 rounded-md object-cover"
            />
          </div>
        ) : (
          <Empty className="aspect-[3/4] w-52 min-h-0 flex-none border border-dashed p-4">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImageIcon />
              </EmptyMedia>
              <EmptyTitle>No {label.toLowerCase()} yet</EmptyTitle>
              <EmptyDescription>
                {about
                  ? "Upload a photo to show beside the About text."
                  : kind === "player"
                    ? "Upload a photo so this Player can be public on the Roster."
                    : "Upload a photo for this Coach."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <FieldDescription className="text-muted-foreground flex items-center gap-1 text-sm">
          <InfoIcon />
          <span>Supported JPEG, PNG, or WebP. Max size 5 MB.</span>
        </FieldDescription>
      </CardContent>
      <CardFooter className="gap-2">{actions}</CardFooter>
    </Card>
  );
}
