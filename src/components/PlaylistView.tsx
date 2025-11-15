import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Play, Pause, MoreHorizontal, Clock, Heart, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { useAudioPlayer } from "../contexts/AudioPlayerContext";
import logger from "../utils/logger";

import { Track } from "../utils/musicData";

interface PlaylistViewProps {
  favoriteArtistTracks?: Track[];
  otherTracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onTrackSelect: (track: Track) => void;
  moodDescription: string;
}

export function PlaylistView({ 
  favoriteArtistTracks = [],
  otherTracks, 
  currentTrack, 
  isPlaying, 
  onTrackSelect,
  moodDescription 
}: PlaylistViewProps) {
  const { currentUrl, isPlaying: audioPlaying, playUrl, pause, stop } = useAudioPlayer();
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);
  const [playingPreviewLoading, setPlayingPreviewLoading] = useState<string | null>(null);
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTotalDuration = (tracks: Track[]) => {
    const total = tracks.reduce((sum, track) => sum + track.duration, 0);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const renderTrackList = (tracks: Track[], startIndex: number = 0) => {
    return tracks.map((track, index) => {
      const trackIndex = startIndex + index;
      const isCurrentTrack = currentTrack?.id === track.id;
      return (
        <div
          key={track.id}
          className={`flex items-center gap-4 p-4 border-b border-border/30 last:border-b-0 hover:bg-primary/5 hover:border-primary/20 transition-all cursor-pointer group ${
            isCurrentTrack ? 'bg-primary/10 border-primary/30' : ''
          }`}
          onClick={() => onTrackSelect(track)}
        >
          {/* Track Number / Play Button */}
          <div className="w-8 flex items-center justify-center">
            {isCurrentTrack && isPlaying ? (
              <Button size="icon" variant="ghost" className="w-6 h-6 text-primary">
                <Pause className="w-4 h-4" />
              </Button>
            ) : isCurrentTrack ? (
              <Button size="icon" variant="ghost" className="w-6 h-6 text-primary">
                <Play className="w-4 h-4" />
              </Button>
            ) : (
              <span className="text-sm text-muted-foreground">{trackIndex + 1}</span>
            )}
          </div>

          {/* Album Cover */}
          <div className="w-12 h-12 rounded-md overflow-hidden bg-muted flex-shrink-0">
            <ImageWithFallback
              src={track.coverUrl}
              alt={`${track.album} cover`}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Track Info */}
          <div className="flex-1 min-w-0">
            <h4 className={`font-semibold truncate transition-colors ${isCurrentTrack ? 'text-primary' : 'group-hover:text-foreground'}`}>
              {track.title}
            </h4>
            <p className="text-sm text-muted-foreground truncate group-hover:text-foreground/80 transition-colors">{track.artist}</p>
          </div>

          {/* Album Name */}
          <div className="hidden md:block flex-1 min-w-0">
            <p className="text-sm text-muted-foreground truncate group-hover:text-foreground/60 transition-colors">{track.album}</p>
          </div>

          {/* Duration */}
          <div className="text-sm text-muted-foreground group-hover:text-accent transition-colors font-medium">
            {formatDuration(track.duration)}
          </div>

          {/* Preview button if available */}
          {track.previewUrl ? (
            <Button
              size="icon"
              variant="ghost"
              className="w-8 h-8 text-muted-foreground hover:text-accent hover:bg-accent/10 opacity-0 group-hover:opacity-100 transition-all"
              disabled={playingPreviewLoading === track.id}
              onClick={async (e) => {
                e.stopPropagation();
                const url = track.previewUrl as string;
                  try {
                  setPlayingPreviewLoading(track.id);
                  logger.debug('[PlaylistView] preview button clicked for', track.id);
                  // If same preview is playing, toggle
                  if (playingPreview === track.id) {
                    await playUrl(null);
                    setPlayingPreview(null);
                  } else {
                    await playUrl(url, { autoplay: true });
                    setPlayingPreview(track.id);
                  }
                } catch (err) {
                  logger.warn('[PlaylistView] preview play failed for', track.id, err);
                } finally {
                  setPlayingPreviewLoading(null);
                }
              }}
            >
              {playingPreview === track.id ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </Button>
          ) : (
            <Button size="icon" variant="ghost" className="w-8 h-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          )}
        </div>
      );
    });
  };

  const hasFavoriteArtistTracks = favoriteArtistTracks.length > 0;
  const allTracks = [...favoriteArtistTracks, ...otherTracks];

  return (
    <div className="w-full max-w-2xl">
      {/* Playlist Header */}
      <Card className="mb-6 bg-gradient-to-r from-card/90 to-card/70 backdrop-blur-sm border-primary/30 shadow-lg shadow-primary/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Tu Música Personalizada
              </CardTitle>
              <p className="text-foreground/80 mb-4 text-lg">{moodDescription}</p>
              <div className="flex gap-3">
                <Badge variant="secondary" className="text-sm bg-primary/20 text-primary border-primary/30">
                  <Clock className="w-4 h-4 mr-2" />
                  {getTotalDuration(allTracks)}
                </Badge>
                <Badge variant="secondary" className="text-sm bg-accent/20 text-accent border-accent/30">
                  {allTracks.length} canciones
                </Badge>
                {hasFavoriteArtistTracks && (
                  <Badge variant="outline" className="text-sm border-primary/50 text-primary bg-primary/10">
                    <Heart className="w-4 h-4 mr-2" />
                    {favoriteArtistTracks.length} favoritas
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Favorite Artists Section */}
      {hasFavoriteArtistTracks && (
        <Card className="mb-4 bg-card/80 backdrop-blur-sm border-primary/20 shadow-md shadow-primary/5">
          <CardHeader className="pb-3 bg-gradient-to-r from-primary/10 to-transparent">
            <CardTitle className="text-xl flex items-center gap-3 text-primary">
              <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                <Heart className="w-5 h-5 fill-current" />
              </div>
              De tus artistas favoritos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {renderTrackList(favoriteArtistTracks, 0)}
          </CardContent>
        </Card>
      )}

      {/* Other Recommendations Section */}
      {otherTracks.length > 0 && (
        <Card className="bg-card/80 backdrop-blur-sm border-accent/20 shadow-md shadow-accent/5">
          <CardHeader className="pb-3 bg-gradient-to-r from-accent/10 to-transparent">
            <CardTitle className="text-xl flex items-center gap-3 text-accent">
              <div className="w-8 h-8 bg-accent/20 rounded-lg flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              {hasFavoriteArtistTracks ? 'Nuevos descubrimientos' : 'Recomendaciones para ti'}
            </CardTitle>
            {hasFavoriteArtistTracks && (
              <p className="text-sm text-foreground/70">
                Nueva música que podría gustarte según tu estado de ánimo
              </p>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {renderTrackList(otherTracks, favoriteArtistTracks.length)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}