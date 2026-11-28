"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Radix Select has no empty value; this one stands for "param not set". */
const UNSET = "__all";

/**
 * A dropdown kept in one URL search param. The first option (`allLabel`) removes
 * the param: "All types", "Newest first", and so on.
 */
export function ParamFilter({
  param,
  label,
  allLabel,
  options,
}: {
  param: string;
  label: string;
  allLabel: string;
  options: readonly { value: string; label: string }[];
}) {
  const { replace } = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get(param);
  const selected =
    raw && options.some((option) => option.value === raw) ? raw : UNSET;

  return (
    <Select
      value={selected}
      onValueChange={(value) => {
        const params = new URLSearchParams(searchParams);

        if (value === UNSET) {
          params.delete(param);
        } else {
          params.set(param, value);
        }

        const query = params.toString();
        replace(query ? `${pathname}?${query}` : pathname);
      }}
    >
      <SelectTrigger
        aria-label={`Filter by ${label}`}
        className="bg-card h-9 min-w-36 rounded-none data-[size=default]:h-9"
      >
        <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {label}
        </span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        <SelectItem value={UNSET}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
