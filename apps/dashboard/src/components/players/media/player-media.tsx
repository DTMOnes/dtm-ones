import { LegendMoments } from "@/components/players/media/legend-moments";
import { PlayerGallery } from "@/components/players/media/player-gallery";
import { PlayerPresentationImage } from "@/components/players/media/player-presentation-image";
import { PlayerVideoField } from "@/components/players/media/player-video-field";
import { PlayerVideoList } from "@/components/players/media/player-video-list";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { PlayerDetail } from "@/types/player";

import { VideoCameraIcon } from "@phosphor-icons/react/ssr";

export function PlayerMedia({ player }: { player: PlayerDetail }) {
  return (
    <div className="flex flex-col gap-6">
      <PlayerPresentationImage
        clientId={player.id}
        kind="player"
        url={player.presentationImageUrl}
      />
      {player.isLegend ? (
        <PlayerPresentationImage
          clientId={player.id}
          kind="player"
          slot="about"
          url={player.aboutImageUrl}
        />
      ) : null}
      {player.isLegend ? (
        <LegendMoments clientId={player.id} moments={player.moments} />
      ) : null}
      <PlayerGallery
        clientId={player.id}
        kind="player"
        images={player.gallery}
      />
      <Card>
        <CardHeader>
          <CardTitle>YouTube videos</CardTitle>
          <CardDescription>
            Videos are optional. Paste a public YouTube URL. Drag to reorder:
            video 1 shows first on the profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <PlayerVideoField playerId={player.id} />
          <Separator />
          {player.videos.length === 0 ? (
            <Empty className="min-h-36 border border-dashed py-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <VideoCameraIcon />
                </EmptyMedia>
                <EmptyTitle>No videos yet</EmptyTitle>
                <EmptyDescription>
                  Paste a YouTube URL so visitors can watch highlights on this
                  profile.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <PlayerVideoList playerId={player.id} videos={player.videos} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
