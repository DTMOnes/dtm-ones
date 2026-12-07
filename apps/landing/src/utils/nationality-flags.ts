// Nationality is free text typed by Staff ("USA", "Argentino", "USA - Puerto Rico").
// Country names in English and Spanish come from Intl; the rest is listed here.
const ALIASES: Record<string, string> = {
  usa: "us",
  us: "us",
  "united states of america": "us",
  american: "us",
  uk: "gb",
  "great britain": "gb",
  british: "gb",
  england: "gb-eng",
  english: "gb-eng",
  scotland: "gb-sct",
  wales: "gb-wls",
  "northern ireland": "gb-nir",
  holland: "nl",
  "czech republic": "cz",
  turkey: "tr",
  bosnia: "ba",
  macedonia: "mk",
  "ivory coast": "ci",
  korea: "kr",
  "dr congo": "cd",
  "democratic republic of the congo": "cd",
  "republic of the congo": "cg",
  congo: "cg",
  myanmar: "mm",
  burma: "mm",
  "hong kong": "hk",
  kosovo: "xk",
  argentine: "ar",
  argentinian: "ar",
  argentino: "ar",
  argentina: "ar",
  bahamian: "bs",
  brazilian: "br",
  brasileno: "br",
  canadian: "ca",
  chilean: "cl",
  chileno: "cl",
  colombian: "co",
  colombiano: "co",
  cuban: "cu",
  cubano: "cu",
  dominican: "do",
  dominicano: "do",
  ecuadorian: "ec",
  ecuatoriano: "ec",
  french: "fr",
  german: "de",
  italian: "it",
  mexican: "mx",
  mexicano: "mx",
  nigerian: "ng",
  panamanian: "pa",
  "puerto rican": "pr",
  puertorriqueno: "pr",
  serbian: "rs",
  spanish: "es",
  espanol: "es",
  uruguayan: "uy",
  uruguayo: "uy",
  venezuelan: "ve",
  venezolano: "ve",
};

function normalize(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const byName = new Map<string, string>();
for (const language of ["es", "en"]) {
  const names = new Intl.DisplayNames([language], { type: "region" });
  for (const a of LETTERS) {
    for (const b of LETTERS) {
      const code = a + b;
      // Old codes (YU, ZR, SU...) share today's names: keep only the current one.
      if (Intl.getCanonicalLocales(`und-${code}`)[0] !== `und-${code}`) continue;
      const name = names.of(code);
      if (name && name !== code) byName.set(normalize(name), code.toLowerCase());
    }
  }
}

function codeOf(name: string): string | undefined {
  const key = normalize(name);
  return ALIASES[key] ?? byName.get(key);
}

/** Flag codes (/assets/flags-4x3/{code}.svg) for each nationality we recognise, in order. */
export function nationalityFlags(nationality: string | null): string[] {
  if (!nationality?.trim()) return [];
  // "Congo - Kinshasa" and "Bosnia & Herzegovina" are one country.
  const whole = codeOf(nationality);
  if (whole) return [whole];
  return nationality
    .split(/\s+-\s+|\s*[/,&]\s*|\s+(?:and|y)\s+/i)
    .map(codeOf)
    .filter((code): code is string => Boolean(code));
}

/** "🇺🇸 USA" → "USA": flag emoji Staff typed, which Windows shows as letters. */
export function withoutFlagEmoji(nationality: string): string {
  return nationality
    .replace(/[\u{1F1E6}-\u{1F1FF}]|\u{1F3F4}[\u{E0061}-\u{E007A}]+\u{E007F}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}
