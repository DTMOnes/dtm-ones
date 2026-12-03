import localFont from "next/font/local";

// Montserrat and Anton from Google Fonts (OFL), kept in the repo: builds no longer
// fetch Google Fonts, whose /l/font?kit= URLs break Next 16.1's font loader
// (vercel/next.js#99114). Same copy in apps/dashboard.
//
// Each family is two faces split by unicode-range, as Google serves them: the
// latin-ext file only downloads when a page shows one of its letters (ć, š, ł...).
// next/font needs literal options, so the ranges are written out each time.

const montserratLatin = localFont({
  src: "./montserrat-latin.woff2",
  weight: "100 900",
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});
const montserratExt = localFont({
  src: "./montserrat-latin-ext.woff2",
  weight: "100 900",
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
  preload: false,
  adjustFontFallback: false,
});
const antonLatin = localFont({
  src: "./anton-latin.woff2",
  weight: "400",
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});
const antonExt = localFont({
  src: "./anton-latin-ext.woff2",
  weight: "400",
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
  preload: false,
  adjustFontFallback: false,
});

// Extended face first: plain Latin letters are outside its range, so they go on to
// the Latin face, and to its size-matched fallback while it loads.
export const montserrat = `${montserratExt.style.fontFamily}, ${montserratLatin.style.fontFamily}`;
export const anton = `${antonExt.style.fontFamily}, ${antonLatin.style.fontFamily}`;
