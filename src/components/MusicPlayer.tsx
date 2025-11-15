import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { MusicBoxLogo } from "./MusicBoxLogo";
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  Shuffle, 
  Repeat, 
  Heart,
  MoreHorizontal
} from "lucide-react";

import { Track } from "../utils/musicData";
import { useAudioPlayer } from "../contexts/AudioPlayerContext";

interface MusicPlayerProps {
  currentTrack: Track;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  playlist: Track[];
}

export function MusicPlayer({ 
  currentTrack, 
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrevious,
  playlist 
}: MusicPlayerProps) {
  const { currentUrl, isPlaying: globalPlaying, playUrl, pause, stop, setVolume: setGlobalVolume } = useAudioPlayer();
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState([75]);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [isLiked, setIsLiked] = useState(false);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [ytReady, setYtReady] = useState(false);

  // Playback / progress effect
  useEffect(() => {
    if (!currentTrack) return;

    // If track has a previewUrl, delegate playback to global audio player
    if (currentTrack.previewUrl) {
      // Avoid calling playUrl if the global player is already playing the same preview
      if (isPlaying) {
        if (!(globalPlaying && currentUrl === currentTrack.previewUrl)) {
          // not already playing this preview -> start from 0 and request play
          setCurrentTime(0);
          playUrl(currentTrack.previewUrl ?? null, { autoplay: true }).catch(() => {});
        } else {
          // already playing same preview, do nothing
        }
      } else {
        // if UI indicates paused but global player is playing this preview, pause it
        if (globalPlaying && currentUrl === currentTrack.previewUrl) {
          pause();
        }
      }

      // Track time roughly while the global player is playing the same url
      if (globalPlaying && currentUrl === currentTrack.previewUrl) {
        const intv = setInterval(() => setCurrentTime(prev => Math.min(prev + 1, currentTrack.duration)), 1000);
        return () => clearInterval(intv);
      }
      return;
    }

    // If no previewUrl but local playback simulation is expected
    if (isPlaying && !currentTrack.youtubeVideoId) {
      const interval = setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= currentTrack.duration) {
            onNext();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [currentTrack, isPlaying, playUrl, pause, globalPlaying, currentUrl, onNext]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const { seekTo } = useAudioPlayer();

  const handleSeek = (value: number[]) => {
    setCurrentTime(value[0]);
    try { seekTo(value[0]); } catch {}
  };

  const toggleRepeat = () => {
    setRepeatMode(prev => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  };

  return (
    <Card className="w-full max-w-md mx-auto bg-gradient-to-br from-card/95 to-card/80 backdrop-blur-sm border border-primary/30 shadow-xl shadow-primary/10">
      <CardContent className="p-6">
        {/* Album Cover */}
        <div className="relative mb-6">
          <div className="aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-muted to-card shadow-inner border border-primary/20">
            <ImageWithFallback
              src={currentTrack.coverUrl}
              alt={`${currentTrack.album} cover`}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute top-3 right-3">
            <Button
              size="icon"
              variant="ghost"
              className="bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm border border-white/20"
              onClick={() => setIsLiked(!isLiked)}
            >
              <Heart className={`w-5 h-5 transition-all ${isLiked ? 'fill-accent text-accent scale-110' : ''}`} />
            </Button>
          </div>
          {/* Logo watermark en la esquina inferior izquierda */}
          <div className="absolute bottom-3 left-3">
            <div className="bg-black/60 rounded-lg p-2 backdrop-blur-sm border border-white/20">
              <MusicBoxLogo size="sm" />
            </div>
          </div>
          {(currentTrack.previewUrl || currentTrack.youtubeVideoId) && (
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="text-xs bg-accent/20 text-accent px-2 py-1 rounded-full">Preview disponible</span>
            </div>
          )}
        </div>

        {/* Track Info */}
        <div className="text-center mb-6">
          <h3 className="font-bold text-xl mb-2 truncate bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">{currentTrack.title}</h3>
          <p className="text-primary font-medium truncate">{currentTrack.artist}</p>
          <p className="text-accent/80 text-sm truncate">{currentTrack.album}</p>
        </div>

        {/* YouTube IFrame playback (simple embed when youtubeVideoId is present) */}
        {currentTrack.youtubeVideoId && (
          <div className="mb-4">
            <div className="aspect-video rounded-lg overflow-hidden border border-border/50">
              <iframe
                ref={ytIframeRef}
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${currentTrack.youtubeVideoId}?autoplay=${isPlaying ? 1 : 0}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-6">
          <Slider
            value={[currentTime]}
            max={currentTrack.duration}
            step={1}
            onValueChange={handleSeek}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(currentTrack.duration)}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <Button
            size="icon"
            variant="ghost"
            className={`text-muted-foreground hover:text-accent transition-all hover:bg-accent/10 ${isShuffled ? 'text-accent bg-accent/20' : ''}`}
            onClick={() => setIsShuffled(!isShuffled)}
          >
            <Shuffle className="w-5 h-5" />
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className="text-muted-foreground hover:text-accent hover:bg-accent/10 transition-all"
            onClick={onPrevious}
          >
            <SkipBack className="w-6 h-6" />
          </Button>

          <Button
            size="icon"
            className="w-16 h-16 bg-gradient-to-br from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground shadow-lg shadow-primary/30 border border-primary/20"
            onClick={onPlayPause}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7" />
            ) : (
              <Play className="w-7 h-7 ml-1" />
            )}
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className="text-muted-foreground hover:text-accent hover:bg-accent/10 transition-all"
            onClick={onNext}
          >
            <SkipForward className="w-6 h-6" />
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className={`text-muted-foreground hover:text-accent hover:bg-accent/10 transition-all relative ${repeatMode !== 'off' ? 'text-accent bg-accent/20' : ''}`}
            onClick={toggleRepeat}
          >
            <Repeat className="w-5 h-5" />
            {repeatMode === 'one' && (
              <span className="absolute text-xs font-bold bg-accent text-accent-foreground rounded-full w-4 h-4 flex items-center justify-center -top-1 -right-1">1</span>
            )}
          </Button>
        </div>

        {/* Volume Control */}
        <div className="flex items-center gap-3 p-3 bg-card/50 rounded-lg border border-border/50">
          <Volume2 className="w-5 h-5 text-primary" />
          <Slider
            value={volume}
            max={100}
            step={1}
            onValueChange={(v: number[]) => { setVolume(v); setGlobalVolume((v[0] || 75) / 100); }}
            className="flex-1"
          />
          <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-accent hover:bg-accent/10 transition-all">
            <MoreHorizontal className="w-5 h-5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}