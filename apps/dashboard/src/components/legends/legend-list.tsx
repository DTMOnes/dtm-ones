"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { reorderLegendsAction } from "@/actions/legends/legends";
import {
  ListRowAvatar,
  ListRowChevron,
  ListRowMeta,
} from "@/components/page/page-frame";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { clientDisplayName } from "@/utils/clients";
import type { LegendListRow } from "@/utils/legends";

function years(legend: LegendListRow): string | null {
  if (legend.dtmFrom && legend.dtmTo)
    return `With DTM ${legend.dtmFrom}–${legend.dtmTo}`;
  return null;
}

/**
 * The Legends in landing order: the first one opens on load. Drag a row by its handle
 * (or focus the handle and use the arrow keys) to move it; the order saves on drop.
 */
export function LegendList({ legends }: { legends: LegendListRow[] }) {
  const router = useRouter();
  const saved = legends.map((legend) => legend.id);
  const [order, setOrder] = useState(saved);
  const [dragging, setDragging] = useState<string | null>(null);

  // Legends added or removed: start again from what the server has.
  const [seen, setSeen] = useState(saved.join());
  if (seen !== saved.join()) {
    setSeen(saved.join());
    setOrder(saved);
  }

  const reorder = useAction(reorderLegendsAction, {
    onSuccess: () => router.refresh(),
    onError: ({ error }) => {
      setOrder(saved);
      toast.error(error.serverError?.message ?? "The new order was not saved.");
    },
  });

  function save(next: string[]) {
    if (next.join() !== saved.join()) {
      reorder.execute({ ids: next });
    }
  }

  function move(id: string, to: number) {
    const next = order.filter((other) => other !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    setOrder(next);
    return next;
  }

  const byId = new Map(legends.map((legend) => [legend.id, legend]));

  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-sm">
        Drag to set the order on the Legends page. The first one opens on load.
      </p>
      <ol className="flex flex-col gap-2">
        {order.map((id, index) => {
          const legend = byId.get(id);
          if (!legend) return null;
          const isPublic = legend.visibility === "public";
          const description = [years(legend), legend.legendHighlight]
            .filter(Boolean)
            .join(" · ");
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
                aria-label={`Move ${clientDisplayName("player", legend.name)}. Use the arrow keys or drag.`}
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
              <Item
                variant="muted"
                asChild
                // A blue bar on the left marks the public Legends.
                className={
                  isPublic
                    ? "border-l-primary min-w-0 flex-1 border-l-[3px]"
                    : "border-l-foreground/15 min-w-0 flex-1 border-l-[3px]"
                }
              >
                <Link href={`/legends/${legend.id}`}>
                  <ListRowAvatar name={legend.name} />
                  <ItemContent>
                    <ItemTitle>
                      {clientDisplayName("player", legend.name)}
                    </ItemTitle>
                    {description ? (
                      <ItemDescription>{description}</ItemDescription>
                    ) : null}
                  </ItemContent>
                  <ItemActions>
                    {index === 0 ? (
                      <span className="bg-secondary text-primary ring-primary/40 px-1.5 py-px text-[11px] font-medium ring-1">
                        Opens first
                      </span>
                    ) : null}
                    {isPublic ? (
                      <span className="text-primary text-sm font-medium">
                        Public
                      </span>
                    ) : (
                      <ListRowMeta>Private</ListRowMeta>
                    )}
                    <ListRowChevron />
                  </ItemActions>
                </Link>
              </Item>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
