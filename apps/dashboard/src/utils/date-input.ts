/** A date typed as digits only, shown DD-MM-YYYY: "28071977" becomes "28-07-1977". */
export function formatDateDigits(typed: string): string {
  const digits = typed.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("-");
}
