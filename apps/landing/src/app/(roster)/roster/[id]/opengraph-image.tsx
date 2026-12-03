import { headers } from "next/headers";
import { ImageResponse } from "next/og";
import sharp from "sharp";

import { getPublicRosterPlayer } from "@/lib/roster/queries";
import { nationalityFlags } from "@/utils/nationality-flags";
import { positionLabel, splitName } from "@/utils/player-display";

// The picture a shared profile link shows (WhatsApp, Instagram...): the player's photo
// on the left; name, position, height, nationality (with flags) and birth date on the
// right. Sent as a JPEG:
// WhatsApp only shows the large preview for light images (about 300 KB), and a PNG
// with a photo weighs more.

export const alt = "DTMones player profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

const NAVY_950 = "#050b1c";
const NAVY_800 = "#0e2147";
const BLUE_500 = "#0369b0";
const SKY_300 = "#8cc4f2";
const INK_2 = "#a8b5cc";

/** A Google font cut down to `text`; null if it cannot be fetched (the default font is used). */
async function googleFont(family: string, weight: number, text: string) {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`,
    ).then((response) => response.text());
    const url = css.match(
      /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
    )?.[1];
    if (!url) return null;
    const response = await fetch(url);
    return response.ok ? await response.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** This site's own origin, to fetch its images and files. */
async function origin() {
  const host = (await headers()).get("host");
  return `${host?.startsWith("localhost") ? "http" : "https"}://${host}`;
}

/**
 * The photo's bytes, or null (the card is then drawn without it). It goes through the
 * site's image optimizer, which answers JPEG when WebP is not accepted: the image
 * renderer cannot draw WebP photos.
 */
async function photo(url: string | null) {
  if (!url) return null;
  try {
    const response = await fetch(
      `${await origin()}/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`,
      { headers: { accept: "image/jpeg,image/png" } },
    );
    return response.ok ? await response.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** One of the site's files (`/assets/...`) as bytes, or null. */
async function asset(path: string) {
  try {
    const response = await fetch(`${await origin()}${path}`);
    return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

function pngUrl(png: Buffer) {
  return `data:image/png;base64,${png.toString("base64")}`;
}

const FLAG = { width: 40, height: 30 };

/**
 * A country flag (flag-icons 4:3) as a PNG data URL, or null. Drawn with sharp, not by
 * the image renderer: that one leaves the US stars out and fails on some flags.
 */
async function flag(code: string) {
  const svg = await asset(`/assets/flags-4x3/${code}.svg`);
  if (!svg) return null;
  try {
    return pngUrl(await sharp(svg, { density: 300 }).resize(FLAG).png().toBuffer());
  } catch {
    return null;
  }
}

/** `Born Mar 14, 2001` */
function born(date: string | null): string | null {
  if (!date) return null;
  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
  return `Born ${formatted}`;
}

/** `5'9" · 175 cm` */
function height(cm: number | null): string | null {
  if (cm == null) return null;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm`;
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getPublicRosterPlayer(id);
  const { first, last } = splitName(client?.full_name ?? "DTMones");
  const nationality = client?.nationality ?? null;
  const lines = client
    ? [
        positionLabel(client),
        height(client.height_cm),
        nationality,
        born(client.birth_date),
      ].filter((line): line is string => Boolean(line))
    : [];
  const text = `${first}${last}${lines.join("")}DTMones`;

  const [logo, flags, image, anton, montserrat, montserratBold] = await Promise.all([
    asset("/assets/dtm-ones-wordmark.png").then((png) => png && pngUrl(png)),
    Promise.all(nationalityFlags(nationality).map(flag)).then((urls) =>
      urls.filter((url) => url !== null),
    ),
    photo(client?.presentation_image_url ?? null),
    googleFont("Anton", 400, `${last}DTMones`.toUpperCase()),
    googleFont("Montserrat", 500, text),
    googleFont("Montserrat", 700, text + text.toUpperCase()),
  ]);
  const fonts = [
    anton && { name: "Anton", data: anton, weight: 400 as const },
    montserrat && {
      name: "Montserrat",
      data: montserrat,
      weight: 500 as const,
    },
    montserratBold && {
      name: "Montserrat",
      data: montserratBold,
      weight: 700 as const,
    },
  ].filter((font) => font !== null);

  const png = new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: NAVY_950,
      }}
    >
      {image ? (
        <div
          style={{
            display: "flex",
            width: "45%",
            height: "100%",
            alignItems: "flex-end",
            justifyContent: "center",
            background: NAVY_800,
            overflow: "hidden",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img
            src={image as unknown as string}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "bottom",
            }}
          />
        </div>
      ) : null}
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 56px",
          borderLeft: `11px solid ${BLUE_500}`,
          fontFamily: "Montserrat",
          color: "#fff",
        }}
      >
        {first ? (
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: "0.3em",
              color: SKY_300,
              textTransform: "uppercase",
            }}
          >
            {first}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: "Anton",
            fontSize: last.length > 10 ? 76 : 96,
            lineHeight: 1,
            marginTop: 6,
            textTransform: "uppercase",
          }}
        >
          {last}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 26,
            fontSize: 30,
            lineHeight: 1.6,
            color: INK_2,
          }}
        >
          {lines.map((line, index) => (
            <div
              key={line}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                ...(index === 0 ? { color: "#fff", fontWeight: 700 } : {}),
              }}
            >
              {line === nationality
                ? flags.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                    <img key={url} src={url} {...FLAG} />
                  ))
                : null}
              {line}
            </div>
          ))}
        </div>
        {logo ? (
          // White wordmark, 1035 × 168.
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={logo} width={234} height={38} style={{ marginTop: 32 }} />
        ) : (
          <div
            style={{
              fontFamily: "Anton",
              fontSize: 32,
              marginTop: 30,
              color: SKY_300,
              textTransform: "uppercase",
            }}
          >
            DTMones
          </div>
        )}
      </div>
    </div>,
    { ...size, fonts },
  );
  // Baseline (not progressive) JPEG with its length declared, cached at the CDN so
  // WhatsApp gets it at once: like a plain image file, which it shows large.
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 82, progressive: false })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "content-type": contentType,
      "content-length": String(jpeg.length),
      "cache-control":
        "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
