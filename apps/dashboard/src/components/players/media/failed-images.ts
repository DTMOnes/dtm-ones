import { toast } from "sonner";

export type FailedImage = { name: string; problem: string };

/** One toast per image that could not be added, saying why and what to do. */
export function toastFailedImages(failed: FailedImage[]) {
  for (const { name, problem } of failed.slice(0, 3)) {
    toast.error(`Could not add ${name}`, { description: problem });
  }
  if (failed.length > 3) {
    toast.error(`${failed.length - 3} more images could not be added`, {
      description: "Add them again a few at a time to see why.",
    });
  }
}

export const SAVE_FAILED =
  "The image uploaded but could not be saved. Reload the page and try again.";
