import Image from "next/image";
import { currentEntryId, splitLeagues } from "@dtm/database/career";
import Link from "next/link";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalIcon,
  StarIcon,
  TrophyIcon,
} from "@/components/icons";
import { socials } from "@/config/site";
import type { NewsPost } from "@/types/roster";
import type {
  PublicRosterPlayer,
  PublicRosterSeasonStats,
} from "@/types/roster";
import {
  countDistinct,
  dtmSeasons,
  dtmYears,
  formatBirthDate,
  formatHeight,
  currentLeagues,
  formatStat,
  nationalTeamTag,
  groupNationalTeams,
  positionLabel,
  previousLeagues,
  splitName,
} from "@/utils/player-display";
import { nationalityFlags, withoutFlagEmoji } from "@/utils/nationality-flags";

import Gallery from "./Gallery";
import Highlights from "./Highlights";
import ProfilePhoto from "./ProfilePhoto";
import ShowMore from "./ShowMore";
import WatchHighlightsLink from "./WatchHighlightsLink";
import styles from "./styles.module.scss";

/** flag-icons 4:3, shown as is (same proportion for every country). */
function Flag({ code, size }: { code: string; size: number }) {
  return (
    <Image
      src={`/assets/flags-4x3/${code}.svg`}
      alt=""
      width={Math.round((size * 4) / 3)}
      height={size}
      unoptimized
      draggable={false}
      className={styles.flag}
    />
  );
}

const STAT_LABELS: Array<{
  key: Exclude<keyof PublicRosterSeasonStats, "season">;
  label: string;
  percent?: boolean;
}> = [
  { key: "ppg", label: "PPG" },
  { key: "rpg", label: "RPG" },
  { key: "apg", label: "APG" },
  { key: "mpg", label: "MPG" },
  { key: "spg", label: "SPG" },
  { key: "bpg", label: "BPG" },
  { key: "fg_pct", label: "FG%", percent: true },
  { key: "three_pct", label: "3PT%", percent: true },
  { key: "ft_pct", label: "FT%", percent: true },
];

type LegendLink = { slug: string; name: string } | null;

export default function Profile({
  client,
  news,
  legendNav,
}: {
  client: PublicRosterPlayer;
  news: NewsPost[];
  /** A Legend's profile: the legends before and after it on the Legends page. */
  legendNav?: { prev: LegendLink; next: LegendLink };
}) {
  const { first, last } = splitName(client.full_name);
  const legend = client.legend;
  const position = positionLabel(client);
  const height = formatHeight(client.height_cm);
  // A Legend's age is beside the point: "With DTM" years instead.
  const birthDate = legend ? null : formatBirthDate(client.birth_date);
  const withDtm = legend ? dtmYears(legend.dtm_from, legend.dtm_to) : null;
  const legendStats = legend
    ? [
        {
          label: "Seasons with DTMones",
          value: dtmSeasons(legend.dtm_from, legend.dtm_to),
        },
        {
          label: "Clubs",
          value: countDistinct(client.career.map((entry) => entry.club)),
        },
        { label: "Titles", value: client.awards.length },
        {
          label: "Countries",
          value: countDistinct(client.career.map((entry) => entry.country)),
        },
      ].filter((stat) => stat.value)
    : [];
  const nationality = withoutFlagEmoji(client.nationality ?? "");
  const nationalityFlagCodes = nationalityFlags(nationality);
  const prevLeagues = previousLeagues(client);
  // A Legend's profile has no statistics and no Strengths.
  const stats = legend ? null : client.season_stats;
  const statItems = stats
    ? STAT_LABELS.filter(({ key }) => stats[key] != null)
    : [];
  const aboutImage = legend?.about_image ?? null;
  const strengths =
    !legend && client.strengths.length > 0 ? (
      <>
        <h2 className="kicker">Strengths</h2>
        <ul className={styles.strengths}>
          {client.strengths.map((strength) => (
            <li key={strength}>{strength}</li>
          ))}
        </ul>
      </>
    ) : null;
  const hasAbout =
    Boolean(client.bio?.trim()) || Boolean(strengths) || Boolean(aboutImage);
  const moments = legend?.moments ?? [];
  const hasCareer =
    client.career.length > 0 ||
    client.awards.length > 0 ||
    client.national_teams.length > 0;
  const nationalTag = nationalTeamTag(client.national_teams);
  // Only the Last club, while Staff has it marked Current; otherwise none.
  // A Legend is retired: no club is current.
  const currentId = legend ? null : currentEntryId(client.career);

  return (
    <main className={styles.main}>
      <div className={styles.dots} aria-hidden />
      <div className={styles.container}>
        <div className={styles.toolbar}>
          <Link className={styles.back} href={legend ? "/legends" : "/players"}>
            <ArrowLeftIcon />
            {legend ? "All legends" : "All clients"}
          </Link>
        </div>

        <article className={styles.card}>
          {/* identity */}
          <div className={styles.identity}>
            <div className={styles.photoWrap}>
              <span className={styles.photoFrame} aria-hidden />
              <div className={styles.photo}>
                {client.presentation_image_url ? (
                  <ProfilePhoto
                    src={client.presentation_image_url}
                    name={client.full_name}
                  />
                ) : null}
                {legend?.retired_year ? (
                  <span className={styles.retired}>
                    Retired {legend.retired_year}
                  </span>
                ) : null}
              </div>
            </div>
            <div className={styles.who}>
              {legend ? (
                <p className={styles.legendBadge}>★ DTMones Legend</p>
              ) : null}
              {first ? <p className={styles.first}>{first}</p> : null}
              <div className={styles.nameRow}>
                <h1 className={styles.last}>
                  <span className="sr-only">{first} </span>
                  {last}
                </h1>
                {position ? (
                  <span className={styles.position}>{position}</span>
                ) : null}
              </div>
            </div>
            <div className={styles.details}>
              <ul className={styles.meta}>
                {height ? (
                  <li>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />
                    </svg>
                    <span className={styles.metaStrong}>{height}</span>
                  </li>
                ) : null}
                {birthDate ? (
                  <li>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <rect x="4" y="5" width="16" height="15" rx="1" />
                      <path d="M4 10h16M9 3v4M15 3v4" />
                    </svg>
                    {birthDate}
                  </li>
                ) : null}
                {nationality ? (
                  <li>
                    {/* The flag when the country is known, else the globe. */}
                    {nationalityFlagCodes.length > 0 ? (
                      <span className={styles.withFlag}>
                        {nationalityFlagCodes.map((code) => (
                          <Flag key={code} code={code} size={15} />
                        ))}
                        {nationality}
                      </span>
                    ) : (
                      <>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                        </svg>
                        {nationality}
                      </>
                    )}
                  </li>
                ) : null}
                {withDtm ? (
                  <li>
                    With DTMones{" "}
                    <span className={styles.metaStrong}>{withDtm}</span>
                  </li>
                ) : null}
              </ul>
              <ul className={styles.tags}>
                {nationalTag ? (
                  <li className={`${styles.tag} ${styles.tagNational}`}>
                    <Flag
                      code={client.national_teams[0]!.country_code}
                      size={14}
                    />
                    {nationalTag}
                  </li>
                ) : null}
                {(client.league
                  ? currentLeagues(client.league)
                  : client.last_club
                    ? [withoutFlagEmoji(client.last_club)]
                    : []
                ).map((label) => (
                  <li
                    key={label}
                    className={
                      currentId
                        ? `${styles.tag} ${styles.tagCurrent}`
                        : styles.tag
                    }
                  >
                    {label}
                  </li>
                ))}
                {prevLeagues.map((league) => (
                  <li key={league} className={styles.tag}>
                    {league}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* legend band: the numbers of the career, and the highlights when there are */}
          {legend && (legendStats.length > 0 || client.videos.length > 0) ? (
            <div className={styles.legendBand}>
              {legendStats.length > 0 ? (
                <dl className={styles.legendStats}>
                  {legendStats.map((stat) => (
                    <div key={stat.label}>
                      <dd>{stat.value}</dd>
                      <dt>{stat.label}</dt>
                    </div>
                  ))}
                </dl>
              ) : null}
              {client.videos.length > 0 ? <WatchHighlightsLink /> : null}
            </div>
          ) : null}

          {/* scout band */}
          {!legend && (client.videos.length > 0 || client.eurobasket_link) ? (
            <div className={styles.scout}>
              <p className={styles.scoutTitle}>
                Scout this {client.kind === "coach" ? "coach" : "player"}
              </p>
              <div className={styles.scoutActions}>
                {client.videos.length > 0 ? <WatchHighlightsLink /> : null}
                {client.eurobasket_link ? (
                  <a
                    className="btn btn-ghost"
                    href={client.eurobasket_link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Eurobasket
                    <ExternalIcon />
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* about + strengths (Clients) or the About image (Legends) */}
          {hasAbout ? (
            <section className={styles.about}>
              {client.bio?.trim() ? (
                <div>
                  <h2 className="kicker">About</h2>
                  {client.bio.split(/\n\s*\n/).map((paragraph, index) => (
                    <p
                      key={index}
                      className={index === 0 ? styles.lead : styles.copy}
                    >
                      {paragraph.trim()}
                    </p>
                  ))}
                </div>
              ) : null}
              {aboutImage ? (
                <div className={styles.aboutImage}>
                  <ProfilePhoto
                    src={aboutImage}
                    name={client.full_name}
                    sizes="(max-width: 1000px) 100vw, 380px"
                    priority={false}
                    label={`Open About photo of ${client.full_name}`}
                  />
                </div>
              ) : strengths ? (
                <div>{strengths}</div>
              ) : null}
            </section>
          ) : null}

          {/* a Legend's Moments: a row each (thumbnail, title) that opens to the photo and its text */}
          {moments.length > 0 ? (
            <section className={styles.section}>
              <h2 className="kicker">Moments</h2>
              <ol className={styles.moments}>
                {moments.map((moment, index) => {
                  const [title, ...rest] = moment.caption
                    .split(/\n\s*\n/)
                    .map((paragraph) => paragraph.trim())
                    .filter(Boolean);
                  return (
                    <li key={moment.id}>
                      {/* One `name` for every Moment: opening one closes the one that was open. */}
                      <details
                        className={styles.fold}
                        name="moments"
                        open={index === 0}
                      >
                        <summary className={styles.foldRow}>
                          <span className={styles.foldThumb}>
                            <Image
                              src={moment.image}
                              alt=""
                              fill
                              sizes="56px"
                            />
                          </span>
                          <span className={styles.foldTitle}>
                            {title ?? `Moment ${index + 1}`}
                          </span>
                          <svg
                            className={styles.foldChevron}
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </summary>
                        <div className={styles.moment}>
                          <div className={styles.momentImage}>
                            <ProfilePhoto
                              src={moment.image}
                              name={client.full_name}
                              sizes="(max-width: 1000px) 100vw, 560px"
                              priority={false}
                              label={`Open Moment ${index + 1} photo of ${client.full_name}`}
                            />
                          </div>
                          {rest.length > 0 ? (
                            <div>
                              {rest.map((paragraph, line) => (
                                <p key={line} className={styles.copy}>
                                  {paragraph}
                                </p>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}

          {/* season statistics */}
          {stats && statItems.length > 0 ? (
            <section className={styles.section}>
              <h2 className={`kicker ${styles.centerKicker}`}>
                {stats.season} · Season statistics
              </h2>
              <dl className={styles.statGrid}>
                {statItems.map(({ key, label, percent }, index) => (
                  <div
                    key={key}
                    className={index === 0 ? styles.statLead : undefined}
                  >
                    <dt>{label}</dt>
                    <dd>{formatStat(stats[key], percent)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {/* career + titles & awards */}
          {hasCareer ? (
            <section className={`${styles.section} ${styles.career}`}>
              {client.career.length > 0 || client.national_teams.length > 0 ? (
                <div>
                  <h2 className="kicker">Career</h2>
                  {client.national_teams.length > 0 ? (
                    <div className={styles.national}>
                      <p className={styles.nationalKicker}>National team</p>
                      <ul className={styles.nationalList}>
                        {groupNationalTeams(client.national_teams).map(
                          (group) => (
                            <li key={group.key}>
                              <div className={styles.clubRow}>
                                <span className={styles.nationalName}>
                                  <Flag code={group.country_code} size={24} />
                                  <span className={styles.nationalTeam}>
                                    {group.team}
                                  </span>
                                </span>
                                {group.current && !legend ? (
                                  <span className={styles.currentBadge}>
                                    Current
                                  </span>
                                ) : null}
                              </div>
                              <p className={styles.nationalYears}>
                                {group.years.map((years, index) => (
                                  <span key={years}>
                                    {index > 0 ? " · " : null}
                                    <span className={styles.nationalPeriod}>
                                      {years}
                                    </span>
                                  </span>
                                ))}
                              </p>
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  ) : null}
                  {/* Eight clubs at first; "See more" adds four at a time. */}
                  {client.career.length > 0 ? (
                    <ShowMore
                      list="ol"
                      className={styles.timeline}
                      items={client.career.map((entry) => {
                        const leagues = splitLeagues(entry.league).join(" · ");
                        const country = entry.country
                          ? withoutFlagEmoji(entry.country)
                          : "";
                        return (
                          <li
                            key={entry.id}
                            className={
                              entry.id === currentId
                                ? styles.timelineCurrent
                                : undefined
                            }
                          >
                            <span className={styles.season}>
                              {entry.season}
                            </span>
                            <div>
                              <div className={styles.clubRow}>
                                <span className={styles.club}>
                                  {withoutFlagEmoji(entry.club)}
                                </span>
                                {entry.id === currentId ? (
                                  <span className={styles.currentBadge}>
                                    Current
                                  </span>
                                ) : null}
                              </div>
                              {leagues || country ? (
                                <p className={styles.clubMeta}>
                                  {leagues}
                                  {leagues && country ? " · " : null}
                                  {country ? (
                                    <span className={styles.withFlag}>
                                      {nationalityFlags(country).map((code) => (
                                        <Flag
                                          key={code}
                                          code={code}
                                          size={11}
                                        />
                                      ))}
                                      {country}
                                    </span>
                                  ) : null}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    />
                  ) : null}
                </div>
              ) : null}
              {client.awards.length > 0 ? (
                <div>
                  <h2 className="kicker">Titles &amp; awards</h2>
                  {/* Six titles at first; "See more" adds four at a time. */}
                  <ShowMore
                    className={styles.awards}
                    initial={6}
                    items={client.awards.map((award) => (
                      <li
                        key={award.id}
                        className={
                          award.kind === "individual"
                            ? `${styles.award} ${styles.awardIndividual}`
                            : styles.award
                        }
                      >
                        <span className={styles.awardIcon}>
                          {award.kind === "individual" ? (
                            <StarIcon size={20} color="currentColor" />
                          ) : (
                            <TrophyIcon />
                          )}
                          <span className="sr-only">
                            {award.kind === "individual"
                              ? "Individual award"
                              : "Team title"}
                          </span>
                        </span>
                        <div>
                          <p className={styles.awardTitle}>{award.title}</p>
                          {award.detail ? (
                            <p className={styles.clubMeta}>{award.detail}</p>
                          ) : null}
                        </div>
                        {award.year ? (
                          <span className={styles.awardYear}>{award.year}</span>
                        ) : null}
                      </li>
                    ))}
                  />
                </div>
              ) : null}
            </section>
          ) : null}

          {/* news: Instagram posts about this Client */}
          {news.length > 0 ? (
            <section className={styles.section}>
              <h2 className="kicker">News</h2>
              <ul className={styles.news}>
                {news.map((post) => (
                  <li key={post.src}>
                    <a
                      className={styles.newsItem}
                      href={post.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Image
                        src={post.src}
                        alt={post.alt}
                        width={300}
                        height={400}
                        unoptimized={post.src.startsWith("http")}
                      />
                    </a>
                  </li>
                ))}
              </ul>
              <a
                className={`btn btn-ghost ${styles.feedButton}`}
                href={socials.instagram}
                target="_blank"
                rel="noreferrer"
              >
                See the full feed
              </a>
            </section>
          ) : null}

          {/* highlights */}
          {client.videos.length > 0 ? (
            <section id="highlights" className={styles.section}>
              <h2 className="kicker">Highlights</h2>
              <Highlights videos={client.videos} name={client.full_name} />
            </section>
          ) : null}

          {/* gallery */}
          {client.gallery_images.length > 0 ? (
            <section className={styles.section}>
              <h2 className="kicker">Gallery</h2>
              <Gallery images={client.gallery_images} name={client.full_name} />
            </section>
          ) : null}
        </article>

        {legend ? (
          legendNav?.prev || legendNav?.next ? (
            <nav className={styles.legendNav} aria-label="Other legends">
              {legendNav.prev ? (
                <Link href={`/legends/${legendNav.prev.slug}`}>
                  <ArrowLeftIcon />
                  <span>
                    <small>Previous legend</small>
                    {legendNav.prev.name}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {legendNav.next ? (
                <Link
                  href={`/legends/${legendNav.next.slug}`}
                  className={styles.legendNext}
                >
                  <span>
                    <small>Next legend</small>
                    {legendNav.next.name}
                  </span>
                  <ArrowRightIcon />
                </Link>
              ) : null}
            </nav>
          ) : null
        ) : (
          <div className={styles.contact}>
            <p className={styles.contactTitle}>
              Interested in {first || last}?
            </p>
            <Link className="btn btn-red" href="/contact">
              Contact DTMones
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
