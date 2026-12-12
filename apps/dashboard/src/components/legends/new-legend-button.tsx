"use client";

import { useRouter } from "next/navigation";
import { PlusIcon } from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { createLegendAction } from "@/actions/legends/legends";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Creates a private Legend and opens its editor. */
export function NewLegendButton() {
  const router = useRouter();
  const { execute, isExecuting } = useAction(createLegendAction, {
    onSuccess: ({ data }) => {
      if (data) router.push(`/legends/${data.id}`);
    },
    onError: ({ error }) => {
      toast.error(error.serverError?.message ?? "The Legend was not created.");
    },
  });

  return (
    <Button type="button" disabled={isExecuting} onClick={() => execute()}>
      {isExecuting ? <Spinner /> : <PlusIcon />}
      New Legend
    </Button>
  );
}
