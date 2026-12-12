"use client";

import { FlagIcon } from "@phosphor-icons/react";

import { PageErrorState } from "@/components/page/page-error-state";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorState
      title="National teams"
      description="Clients who play for their national team now. End a period once it is over."
      icon={FlagIcon}
      errorTitle="Could not load national teams"
      errorDescription="Something went wrong while loading national teams. Try again in a moment."
      reset={reset}
    />
  );
}
