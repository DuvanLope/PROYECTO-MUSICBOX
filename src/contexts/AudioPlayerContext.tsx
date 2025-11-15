import React, { createContext, useContext, useRef, useState, useEffect } from 'react';
import logger from '../utils/logger';

type AudioPlayerContextType = {
  currentUrl: string | null;
  isPlaying: boolean;
  volume: number;
  playUrl: (url: string | null, opts?: { autoplay?: boolean }) => Promise<void>;
  seekTo: (seconds: number) => void;
  pause: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
};

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.75);

  useEffect(() => {
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    audio.volume = volume;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentUrl(null);
    };
  const onPlayDebug = () => logger.debug('[AudioPlayer] event: play, src=', audio.src, 'currentTime=', audio.currentTime);
  const onPauseDebug = () => logger.debug('[AudioPlayer] event: pause, src=', audio.src, 'currentTime=', audio.currentTime);
  const onEndedDebug = () => logger.debug('[AudioPlayer] event: ended, src=', audio.src);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlayDebug);
    audio.addEventListener('pause', onPauseDebug);
    audio.addEventListener('ended', onEndedDebug);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlayDebug);
      audio.removeEventListener('pause', onPauseDebug);
      audio.removeEventListener('ended', onEndedDebug);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // prevent rapid repeated calls to playUrl which cause noisy toggle logs in headless tests
  const lastPlayCallRef = useRef<{ url: string | null; ts: number } | null>(null);
  const pendingPlayRef = useRef<Promise<void> | null>(null);

  const playUrl = async (url: string | null, opts?: { autoplay?: boolean }) => {
    const audio = audioRef.current!;
    if (!url) {
    logger.debug('[AudioPlayer] playUrl called with null -> pausing/clearing');
      audio.pause();
      audio.src = '';
      setCurrentUrl(null);
      return;
    }
    const now = Date.now();
    const last = lastPlayCallRef.current;
    // ignore if same url called within 700ms
    if (last && last.url === url && now - last.ts < 700) {
      logger.debug('[AudioPlayer] playUrl ignored (debounce) for url=', url);
      return;
    }
    lastPlayCallRef.current = { url, ts: now };

    logger.debug('[AudioPlayer] playUrl called with url=', url, 'autoplay=', opts?.autoplay);

    // if another play() call is pending, wait a short moment for it to settle
    if (pendingPlayRef.current) {
      try {
        await pendingPlayRef.current;
      } catch (_) {
        // ignore
      }
    }

    if (currentUrl !== url) {
      audio.pause();
      audio.src = url;
      setCurrentUrl(url);
      if (opts?.autoplay ?? true) {
  const p = audio.play().then(() => logger.debug('[AudioPlayer] audio.play() called')).catch((err) => logger.debug('[AudioPlayer] audio.play() failed', err));
        pendingPlayRef.current = p;
        try { await p; } finally { pendingPlayRef.current = null; }
      }
    } else {
      // same url -> toggle play
      if (audio.paused) {
  const p = audio.play().then(() => logger.debug('[AudioPlayer] audio.play() toggled (same url)')).catch((err) => logger.debug('[AudioPlayer] audio.play() failed (toggle)', err));
        pendingPlayRef.current = p;
        try { await p; } finally { pendingPlayRef.current = null; }
      } else {
        audio.pause();
  logger.debug('[AudioPlayer] audio.pause() toggled (same url)');
      }
    }
  };

  const seekTo = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
  };

  const pause = () => {
    const audio = audioRef.current;
    if (!audio) return;
  logger.debug('[AudioPlayer] pause() called');
    audio.pause();
  };

  const stop = () => {
    const audio = audioRef.current;
    if (!audio) return;
  logger.debug('[AudioPlayer] stop() called');
    audio.pause();
    audio.src = '';
    setCurrentUrl(null);
  };

  const setVolume = (v: number) => {
    if (audioRef.current) audioRef.current.volume = v;
    setVolumeState(v);
  };

  return (
    <AudioPlayerContext.Provider value={{ currentUrl, isPlaying, volume, playUrl, seekTo, pause, stop, setVolume }}>
      {children}
    </AudioPlayerContext.Provider>
  );
};

export const useAudioPlayer = () => {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  return ctx;
};

export default AudioPlayerContext;
