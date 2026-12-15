/**
 * A Moment's caption is stored as one text: its title, a blank line, then its
 * description. The landing reads it the same way (first paragraph = title).
 */
export function splitMomentCaption(caption: string): {
  title: string;
  description: string;
} {
  const [title = "", ...rest] = caption.trim().split(/\n\s*\n/);
  return {
    title: title.replace(/\s+/g, " ").trim(),
    description: rest.join("\n\n").trim(),
  };
}

export function joinMomentCaption(title: string, description: string): string {
  return [title.replace(/\s+/g, " ").trim(), description.trim()]
    .filter(Boolean)
    .join("\n\n");
}
