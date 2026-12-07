"use client";

import { useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

import { Input } from "@/components/ui/input";

export default function SearchBar({
  placeholder = "Search by name...",
}: {
  placeholder?: string;
}) {
  const { replace } = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");

  function search(next: string) {
    const params = new URLSearchParams(searchParams);
    if (next) {
      params.set("q", next);
    } else {
      params.delete("q");
    }
    replace(`${pathname}?${params.toString()}`);
  }

  const searchSoon = useDebouncedCallback(search, 300);

  return (
    <div className="relative">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          searchSoon(event.target.value);
        }}
        className={value ? "pr-8" : undefined}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-8 cursor-pointer items-center justify-center"
          onClick={() => {
            searchSoon.cancel();
            setValue("");
            search("");
          }}
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
