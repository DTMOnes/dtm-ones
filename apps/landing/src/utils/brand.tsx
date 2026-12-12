import type { ReactNode } from "react";

/**
 * "DTMones" keeps its own casing inside an all-caps label ("★ DTMones LEGEND"):
 * the name is wrapped in a `.brand` span, which undoes the label's uppercase.
 */
export function brandCase(text: string): ReactNode {
  return text.split(/(DTMones)/).map((part, index) =>
    part === "DTMones" ? (
      <span key={index} className="brand">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
