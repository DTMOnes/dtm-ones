"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { reorderPlayerVideosAction } from "@/actions/players/playerVideo";
import { PlayerVideoListItem } from "@/components/players/media/player-video-list-item";

type Video = { id: string; youtubeUrl: string; title: string | null };

/**
 * The Player's videos in profile order: number 1 shows first on the landing. Drag a
 * row by its handle (or focus the handle and use the arrow keys) to move it; the new
 * order saves on drop.
 */
export function PlayerVideoList({
  playerId,
  videos,
}: {
  playerId: string;
  videos: Video[];
}) {
  const router = useRouter();
  const saved = videos.map((video) => video.id);
  const [order, setOrder] = useState(saved);
  const [dragging, setDragging] = useState<string | null>(null);

  // Videos added, edited or removed: start again from what the server has.
  const [seen, setSeen] = useState(saved.join());
  if (seen !== saved.join()) {
    setSeen(saved.join());
    setOrder(saved);
  }

  const reorder = useAction(reorderPlayerVideosAction, {
    onSuccess: () => router.refresh(),
    onError: ({ error }) => {
      setOrder(saved);
      toast.error(error.serverError?.message ?? "The new order was not saved.");
    },
  });

  function save(next: string[]) {
    if (next.join() !== saved.join()) {
      reorder.execute({ playerId, videoIds: next });
    }
  }

  function move(id: string, to: number) {
    const next = order.filter((other) => other !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    setOrder(next);
    return next;
  }

  const byId = new Map(videos.map((video) => [video.id, video]));

  return (
    <ol className="flex flex-col gap-2">
      {order.map((id, index) => {
        const video = byId.get(id);
        if (!video) return null;
        return (
          <li
            key={id}
            draggable={dragging === id}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              if (!dragging || dragging === id) return;
              event.preventDefault();
              move(dragging, index);
            }}
            onDrop={(event) => event.preventDefault()}
            onDragEnd={() => {
              setDragging(null);
              save(order);
            }}
            className={
              dragging === id
                ? "border-primary bg-primary/5 flex items-center gap-2 border border-dashed"
                : "flex items-center gap-2"
            }
          >
            <button
              type="button"
              aria-label={`Move video ${index + 1}. Use the arrow keys or drag.`}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring cursor-grab p-1 focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing"
              disabled={reorder.isExecuting}
              onPointerDown={() => setDragging(id)}
              onPointerUp={() => setDragging(null)}
              onKeyDown={(event) => {
                const step =
                  event.key === "ArrowUp"
                    ? -1
                    : event.key === "ArrowDown"
                      ? 1
                      : 0;
                if (!step) return;
                event.preventDefault();
                save(move(id, index + step));
              }}
            >
              <DotsSixVerticalIcon className="size-5" />
            </button>
            <span
              className="bg-primary text-primary-foreground font-heading flex size-7 shrink-0 items-center justify-center text-sm"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <PlayerVideoListItem
                url={video.youtubeUrl}
                title={video.title}
                videoId={video.id}
                playerId={playerId}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
