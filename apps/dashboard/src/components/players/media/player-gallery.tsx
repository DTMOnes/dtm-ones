"use client";

import Image from "next/image";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  addPlayerGalleryImageAction,
  removePlayerGalleryImageAction,
} from "@/actions/players/playerImages";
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
import { Spinner } from "@/components/ui/spinner";
import type { PlayerGalleryImage } from "@/types/player";
import {
  PLAYER_IMAGE_CONTENT_TYPES,
  type ClientBlobKind,
} from "@/utils/player-blob-path";

import { ImagesIcon, InfoIcon, TrashIcon } from "@phosphor-icons/react";

export function PlayerGallery({
  clientId,
  kind,
  images,
}: {
  clientId: string;
  kind: ClientBlobKind;
  images: PlayerGalleryImage[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { executeAsync: addImage, isExecuting: isAdding } = useAction(
    addPlayerGalleryImageAction,
    {
      onError: ({ error }) => {
        if (error.serverError) {
          toast.error(error.serverError.message);
        }
      },
    },
  );

  const { executeAsync: removeImage, isExecuting: isRemoving } = useAction(
    removePlayerGalleryImageAction,
    {
      onSuccess: () => {
        router.refresh();
      },
      onError: ({ error }) => {
        if (error.serverError) {
          toast.error(error.serverError.message);
        }
      },
    },
  );

  const busy = uploading || isAdding || isRemoving;

  async function onFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }

    const files = [...fileList];
    setUploading(true);
    let saved = 0;
    const failed: FailedImage[] = [];

    try {
      for (const file of files) {
        const image = await readPlayerImage(file);
        if ("problem" in image) {
          failed.push({ name: file.name, problem: image.problem });
          continue;
        }

        try {
          const blob = await uploadPlayerImage(
            kind,
            clientId,
            "gallery",
            file,
            image.contentType,
          );
          const result = await addImage({
            clientId,
            url: blob.url,
            pathname: blob.pathname,
          });
          if (result?.data?.ok) {
            saved += 1;
          } else if (!result?.serverError) {
            // A server error already shows its own message.
            failed.push({ name: file.name, problem: SAVE_FAILED });
          }
        } catch (error) {
          failed.push({ name: file.name, problem: uploadProblem(error) });
        }
      }

      if (saved > 0) {
        toast.success(
          saved === 1
            ? "Gallery image saved."
            : `${saved} gallery images saved.`,
        );
        router.refresh();
      }
      toastFailedImages(failed);
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gallery Pictures</CardTitle>
        <CardDescription>
          {kind === "player"
            ? "All the pictures in the Player's page gallery."
            : "All the pictures in the Coach's page gallery."}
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
        {images.length === 0 ? (
          <Empty className="min-h-36 border border-dashed py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImagesIcon />
              </EmptyMedia>
              <EmptyTitle>No gallery images yet</EmptyTitle>
              <EmptyDescription>
                {kind === "player"
                  ? "Add photos for the Roster. Gallery may stay empty."
                  : "Add photos for this Coach. Gallery may stay empty."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((image) => (
              <li
                key={image.id}
                className="relative overflow-hidden rounded-lg ring-1 ring-foreground/10"
              >
                <Image
                  src={image.url}
                  alt=""
                  width={400}
                  height={400}
                  className="aspect-square w-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  disabled={busy}
                  aria-label="Remove gallery image"
                  onClick={() => {
                    void removeImage({ clientId, imageId: image.id });
                  }}
                >
                  {isRemoving ? <Spinner /> : <TrashIcon className="size-4" />}
                </Button>
              </li>
            ))}
          </ul>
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
          {uploading || isAdding ? (
            <Spinner />
          ) : (
            <>
              <ImagesIcon />
              Add images
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
