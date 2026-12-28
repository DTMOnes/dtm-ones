"use client";

import { ChatsCircleIcon } from "@phosphor-icons/react";

import { PageErrorState } from "@/components/page/page-error-state";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorState
      title="Contact Test"
      description="Conversations from the hidden page dtmones.com/contact-test-2."
      icon={ChatsCircleIcon}
      errorTitle="Could not load Contact Test"
      errorDescription="The database did not answer. If migration 0020 hasn't run on this database yet, the tables don't exist. Otherwise try again in a moment."
      reset={reset}
    />
  );
}
