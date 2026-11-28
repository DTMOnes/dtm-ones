"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ListIcon, SquaresFourIcon } from "@phosphor-icons/react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** List (one under the other) or grid (rows and columns), kept in ?view=grid. */
export function ViewToggle() {
  const { replace } = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "grid" ? "grid" : "list";

  return (
    <ToggleGroup
      type="single"
      size="sm"
      variant="outline"
      value={view}
      aria-label="Layout"
      className="bg-card"
      onValueChange={(value) => {
        if (!value) {
          return;
        }

        const params = new URLSearchParams(searchParams);

        if (value === "grid") {
          params.set("view", "grid");
        } else {
          params.delete("view");
        }

        const query = params.toString();
        replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      }}
    >
      <ToggleGroupItem value="list" aria-label="List" className="h-9 rounded-none px-3">
        <ListIcon className="size-4.5" />
      </ToggleGroupItem>
      <ToggleGroupItem value="grid" aria-label="Grid" className="h-9 rounded-none px-3">
        <SquaresFourIcon className="size-4.5" />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
