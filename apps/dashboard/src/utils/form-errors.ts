/** The toast when a form won't save: the first field error's reason, if any. */
export function notSavedMessage(errors: unknown): string {
  return `Not saved. ${firstMessage(errors) ?? "Check the fields marked in red."}`;
}

// react-hook-form errors nest (seasonStats.ppg, strengths.1); take the first message.
function firstMessage(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  if (
    "message" in value &&
    typeof value.message === "string" &&
    value.message
  ) {
    return value.message;
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === "ref") continue; // the field's DOM element, not an error
    const message = firstMessage(child);
    if (message) return message;
  }
  return undefined;
}
