import type { SeasonStats } from "@dtm/database";

export type PlayerVisibility = "public" | "private";

export type PlayerVideo = {
  id: string;
  youtubeUrl: string;
  title: string | null;
};

export type PlayerGalleryImage = {
  id: string;
  url: string;
};

export type Player = {
  id: string;
  name: string | null;
  nationality: string | null;
  lastClub: string | null;
  eurobasketLink: string | null;
  visibility: PlayerVisibility;
  heightCm: number | null;
  categoryId: string | null;
  categoryName: string | null;
  presentationImageUrl: string | null;
  birthDate: string | null;
  league: string | null;
  bio: string | null;
  strengths: string[] | null;
  seasonStats: SeasonStats | null;
  instagramHashtag: string | null;
  /** Shows in the landing's DTM Argentina tab instead of Worldwide. */
  dtmArgentina: boolean;
  /** Shows in the landing's DTMones Fem tab (women) instead of Worldwide. */
  dtmFem: boolean;
  /** The roster card's stats, in order; empty = the default four. */
  cardStats: string[];
  /** On the landing's Legends page instead of the roster. */
  isLegend: boolean;
  dtmFrom: number | null;
  dtmTo: number | null;
  retiredYear: number | null;
  legendHighlight: string | null;
  aboutImageUrl: string | null;
};

/** A Legend's Moment: an image with a caption on the profile. */
export type LegendMoment = {
  id: string;
  imageUrl: string;
  caption: string;
};

export type PlayerDetail = Player & {
  gallery: PlayerGalleryImage[];
  /** Legends only; empty for other Players. */
  moments: LegendMoment[];
  videos: PlayerVideo[];
};
