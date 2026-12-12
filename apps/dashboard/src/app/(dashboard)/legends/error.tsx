"use client";

import { StarIcon } from "@phosphor-icons/react";

import { PageErrorState } from "@/components/page/page-error-state";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorState
      title="Legends"
      description="Retired players on the landing's Legends page."
      icon={StarIcon}
      errorTitle="Could not load Legends"
      errorDescription="Something went wrong while loading Legends. Try again in a moment."
      reset={reset}
    />
  );
}
