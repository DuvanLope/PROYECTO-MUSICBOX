import { useState, useEffect } from "react";
import { UserPreferencesSelector } from "./components/UserPreferencesSelector";
import { MoodSelector } from "./components/MoodSelector";
import { MusicPlayer } from "./components/MusicPlayer";
import { PlaylistView } from "./components/PlaylistView";
import { AuthForm } from "./components/AuthForm";
import { Button } from "./components/ui/button";
import { ArrowLeft, LogOut } from "lucide-react";
import { MusicBoxLogo } from "./components/MusicBoxLogo";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { getMoodDescription, Track, UserPreferences, getTracksForFavoriteArtistsAsync, getPersonalizedRecommendationsAsync, popularArtists } from "./utils/musicData";
import logger from './utils/logger';
import { getPlaylistByFilters, getTopTracksForArtists } from "./utils/ytmusicClient";
import { saveUserPreferences, getUserPreferences } from "./utils/userPreferences";
import { supabase } from "./utils/supabase/client";

interface User {
  email: string;
  name: string;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingTimeout, setLoadingTimeout] = useState(false);
  const [currentView, setCurrentView] = useState<'preferences' | 'mood' | 'player'>('preferences');
  const [userPreferences, setUserPreferences] = useState<UserPreferences | null>(null);
  const [selectedMood, setSelectedMood] = useState<string>('');
  const [selectedActivity, setSelectedActivity] = useState<string>('');
  const [favoriteArtistTracks, setFavoriteArtistTracks] = useState<Track[]>([]);
  const [otherTracks, setOtherTracks] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPreloadingTracks, setIsPreloadingTracks] = useState(false);

  // Check for existing auth session on app load
  useEffect(() => {
    const checkSession = async () => {
      try {
        // Set a timeout for the entire session check process
        const sessionTimeout = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session check timeout')), 15000)
        );
        
        const sessionCheckPromise = (async () => {
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            logger.warn('Session check error:', error);
            return;
          }
          
          if (session?.user) {
            const userData = {
              email: session.user.email || '',
              name: session.user.user_metadata?.name || 'Usuario'
            };
            setUser(userData);
            setIsAuthenticated(true);
            
            // Try to load user preferences with timeout
            try {
              const preferences = await getUserPreferences();
              if (preferences) {
                      setUserPreferences(preferences);
                      // Try to preload tracks for a smoother experience.
                      (async () => {
                        setIsPreloadingTracks(true);
                        try {
                          // Prefer iTunes previews first
                          let favTracks = await getTracksForFavoriteArtistsAsync(preferences, 12);
                          if (!favTracks || !favTracks.length) {
                            // Fallback to YTMusic top tracks mapping
                            try {
                              const yt = await getTopTracksForArtists(preferences.favoriteArtists.map(a => a.name), 30);
                              const mapped: Track[] = yt.map(t => ({
                                id: t.videoId,
                                title: t.title,
                                artist: t.artists?.[0]?.name || 'Unknown',
                                album: t.album?.name || '',
                                duration: t.duration_seconds ? Math.max(5, Math.min(1200, t.duration_seconds)) : 180,
                                coverUrl: t.thumbnails?.[0]?.url || '',
                                youtubeVideoId: t.videoId,
                                mood: [],
                                activity: [],
                                genre: ''
                              }));
                              favTracks = mapped;
                            } catch (ytErr) {
                              logger.warn('[App] YTMusic fallback failed during session load', ytErr);
                            }
                          }

                          if (favTracks && favTracks.length) {
                            setFavoriteArtistTracks(favTracks.slice(0, 10));
                            setCurrentTrack(favTracks[0]);
                            setCurrentTrackIndex(0);
                            setCurrentView('player');
                            setIsPlaying(true);
                          } else {
                            // No tracks available yet; keep user in mood flow so they can refine
                            setCurrentView('mood');
                          }
                        } catch (e) {
                          logger.warn('[App] failed to preload tracks after session load', e);
                          setCurrentView('mood');
                        } finally {
                          setIsPreloadingTracks(false);
                        }
                      })();
                  }
            } catch (prefError) {
              logger.warn('Error loading preferences, continuing without them:', prefError);
              // Continue without preferences - user can set them up again
            }
          }
        })();

        await Promise.race([sessionCheckPromise, sessionTimeout]);
      } catch (error) {
        logger.warn('Session initialization timed out or failed:', error);
        setLoadingTimeout(true);
        // Continue to set loading false so app doesn't hang
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();

    // DEV helper: if URL contains ?dev_prefs=1 open the preferences selector automatically
    try {
      if (import.meta.env.DEV) {
        const params = new URL(window.location.href).searchParams;
        if (params.get('dev_prefs') === '1') {
          setCurrentView('preferences');
        }
      }
    } catch (e) {
      // ignore in non-browser env
    }

    // Set a maximum loading time
    const maxLoadingTimeout = setTimeout(() => {
      if (isLoading) {
        logger.warn('Max loading time exceeded, forcing app to continue');
        setLoadingTimeout(true);
        setIsLoading(false);
      }
    }, 20000);

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const userData = {
            email: session.user.email || '',
            name: session.user.user_metadata?.name || 'Usuario'
          };
          setUser(userData);
          setIsAuthenticated(true);
          
          // Try to load user preferences with timeout (non-blocking)
          try {
            const preferences = await getUserPreferences();
            if (preferences) {
              setUserPreferences(preferences);
              // Preload tracks (prefer iTunes previews)
              (async () => {
                setIsPreloadingTracks(true);
                try {
                  let favTracks = await getTracksForFavoriteArtistsAsync(preferences, 12);
                  if (!favTracks || !favTracks.length) {
                    const yt = await getTopTracksForArtists(preferences.favoriteArtists.map(a => a.name), 30);
                    const mapped: Track[] = yt.map(t => ({
                      id: t.videoId,
                      title: t.title,
                      artist: t.artists?.[0]?.name || 'Unknown',
                      album: t.album?.name || '',
                      duration: t.duration_seconds ? Math.max(5, Math.min(1200, t.duration_seconds)) : 180,
                      coverUrl: t.thumbnails?.[0]?.url || '',
                      youtubeVideoId: t.videoId,
                      mood: [],
                      activity: [],
                      genre: ''
                    }));
                    favTracks = mapped;
                  }
                  if (favTracks && favTracks.length) {
                    setFavoriteArtistTracks(favTracks.slice(0, 10));
                    setCurrentTrack(favTracks[0]);
                    setCurrentTrackIndex(0);
                    setCurrentView('player');
                    setIsPlaying(true);
                  } else {
                    setCurrentView('mood');
                  }
                } catch (e) {
                  logger.warn('[App] failed to preload tracks after sign-in', e);
                  setCurrentView('mood');
                } finally {
                  setIsPreloadingTracks(false);
                }
              })();
            }
          } catch (prefError) {
            logger.warn('Error loading preferences after sign in:', prefError);
            // User will need to set preferences again
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setIsAuthenticated(false);
          setCurrentView('preferences');
          setUserPreferences(null);
          setIsPlaying(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
      clearTimeout(maxLoadingTimeout);
    };
  }, [isLoading]);

  // DEV fallback: if authenticated but no preferences/tracks, populate with popular artists (only for dev/testing)
  useEffect(() => {
    (async () => {
      try {
        if (isAuthenticated && (!userPreferences || userPreferences.favoriteArtists.length === 0) && favoriteArtistTracks.length === 0) {
          logger.info('[App][DEV-FALLBACK] No preferences/tracks found — populating from popularArtists for testing');
          const testPrefs: UserPreferences = {
            favoriteArtists: popularArtists.slice(0, 6).map(a => ({ name: a.name })),
            favoriteGenres: []
          };
          setUserPreferences(testPrefs);
          setCurrentView('mood');
          setIsPreloadingTracks(true);
          try {
            let favTracks = await getTracksForFavoriteArtistsAsync(testPrefs, 12);
            if (!favTracks.length) favTracks = await getTracksForFavoriteArtistsAsync(testPrefs, 30);
            logger.info('[App][DEV-FALLBACK] fetched tracks for popular artists:', favTracks.length);
            if (favTracks.length) {
              setFavoriteArtistTracks(favTracks.slice(0, 10));
              setCurrentTrack(favTracks[0]);
              setCurrentTrackIndex(0);
              setCurrentView('player');
              setIsPlaying(true);
            }
          } catch (e) { logger.warn('[App][DEV-FALLBACK] failed to fetch fav tracks', e); }
          finally { setIsPreloadingTracks(false); }
        }
      } catch (e) { /* ignore */ }
    })();
  }, [isAuthenticated, userPreferences, favoriteArtistTracks.length]);

  const handleAuthSuccess = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        logger.warn('Logout error:', error);
      }
      // State cleanup will be handled by onAuthStateChange
    } catch (error) {
      logger.warn('Error during logout:', error);
      // Manual cleanup in case of error
      setUser(null);
      setIsAuthenticated(false);
      setCurrentView('preferences');
      setUserPreferences(null);
      setIsPlaying(false);
    }
  };

  const handlePreferencesComplete = async (preferences: UserPreferences) => {
    // Set preferences immediately so user can continue
    setUserPreferences(preferences);
    setCurrentView('mood');
    try {
      (async () => {
        try{
          let favTracks = await getTracksForFavoriteArtistsAsync(preferences, 12);
          logger.debug('[App] fetched favTracks (limit12)', favTracks?.length);
          if (!favTracks || !favTracks.length) {
            // retry with larger per-artist limit
            favTracks = await getTracksForFavoriteArtistsAsync(preferences, 30);
            logger.debug('[App] fetched favTracks (limit30)', favTracks?.length);
          }
          setFavoriteArtistTracks(favTracks);
  } catch(e) { logger.warn('Failed to fetch fav tracks', e); }
      })();
    } catch (e) { /* ignore */ }
    
    // Save preferences to database in background
    try {
      const saved = await saveUserPreferences(preferences);
      if (saved) {
        toast.success('Preferencias guardadas correctamente');
      } else {
        toast.error('Error al guardar preferencias, pero puedes continuar');
      }
    } catch (error) {
      logger.warn('Warning: Failed to save preferences to database:', error);
      toast.error('Error al guardar preferencias, pero puedes continuar');
    }
  };

  const handleMoodSelection = async (mood: string, activity: string) => {
    if (!userPreferences) return;

    setSelectedMood(mood);
    setSelectedActivity(activity);

    // Persistir mood/activity en preferencias del usuario (no bloqueante)
    try {
      const newPrefs = { ...userPreferences, selectedMood: mood, selectedActivity: activity };
      setUserPreferences(newPrefs);
      // Guardar en segundo plano
      (async () => { try { await saveUserPreferences(newPrefs); } catch {} })();
    } catch {}

    try {
      // First try real playlist from ytmusic backend
      const ytTracks = await getPlaylistByFilters({
        artists: userPreferences.favoriteArtists.map(a => a.name),
        genres: userPreferences.favoriteGenres,
        moods: [mood, activity],
        limit: 30
      });
      const mapped: Track[] = (ytTracks || []).map((t) => ({
        id: t.videoId,
        title: t.title,
        artist: t.artists?.[0]?.name || 'Unknown',
        album: t.album?.name || '',
        duration: t.duration_seconds ? Math.max(5, Math.min(1200, t.duration_seconds)) : 180,
        coverUrl: t.thumbnails?.[0]?.url || '',
        previewUrl: undefined,
        youtubeVideoId: t.videoId,
        mood: [mood],
        activity: [activity],
        genre: ''
      }));
      const favNames = userPreferences.favoriteArtists.map(a => a.name.toLowerCase());
      const fav = mapped.filter(m => favNames.some(n => m.artist.toLowerCase().includes(n)) ).slice(0, 10);
      const other = mapped.filter(m => !fav.includes(m)).slice(0, 20);
      if (mapped.length) {
        setFavoriteArtistTracks(fav);
        setOtherTracks(other);
        const firstTrack = fav.length > 0 ? fav[0] : other[0];
        setCurrentTrack(firstTrack || null);
        setCurrentTrackIndex(0);
        setCurrentView('player');
        setIsPlaying(true);
        return;
      } else {
        // Fallback to iTunes-based recommendations which include previewUrl when available
        try {
          const itunesRes = await getPersonalizedRecommendationsAsync(mood, activity, userPreferences);
          const favIt = itunesRes.favoriteArtistTracks || [];
          const otherIt = itunesRes.otherRecommendations || [];
          if (favIt.length || otherIt.length) {
            setFavoriteArtistTracks(favIt);
            setOtherTracks(otherIt);
            const firstTrack = favIt.length > 0 ? favIt[0] : otherIt[0];
            setCurrentTrack(firstTrack || null);
            setCurrentTrackIndex(0);
            setCurrentView('player');
            setIsPlaying(true);
            return;
          }
        } catch (ie) {
          // continue to empty fallback below
        }
        // As a stronger fallback, try fetching top tracks for favorite artists directly from iTunes
        try {
          const favTracks = await getTracksForFavoriteArtistsAsync(userPreferences);
          if (favTracks.length) {
            setFavoriteArtistTracks(favTracks.slice(0, 10));
            setOtherTracks([]);
            setCurrentTrack(favTracks[0]);
            setCurrentTrackIndex(0);
            setCurrentView('player');
            setIsPlaying(true);
            return;
          }
        } catch (ie2) {
          logger.warn('iTunes fallback failed', ie2);
        }
      }
    } catch (e) {
      // Sin fallback local/iTunes: dejar vacía la playlist si falla
      setFavoriteArtistTracks([]);
      setOtherTracks([]);
      setCurrentTrack(null);
      setCurrentTrackIndex(0);
      setCurrentView('player');
    }
  };

  const getAllTracks = () => [...favoriteArtistTracks, ...otherTracks];

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    const allTracks = getAllTracks();
    const nextIndex = (currentTrackIndex + 1) % allTracks.length;
    setCurrentTrackIndex(nextIndex);
    setCurrentTrack(allTracks[nextIndex]);
    setIsPlaying(true);
  };

  const handlePrevious = () => {
    const allTracks = getAllTracks();
    const prevIndex = currentTrackIndex === 0 ? allTracks.length - 1 : currentTrackIndex - 1;
    setCurrentTrackIndex(prevIndex);
    setCurrentTrack(allTracks[prevIndex]);
    setIsPlaying(true);
  };

  const handleTrackSelect = (track: Track) => {
    const allTracks = getAllTracks();
    const trackIndex = allTracks.findIndex(t => t.id === track.id);
    setCurrentTrackIndex(trackIndex);
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  const handleBackToMoodSelector = () => {
    setCurrentView('mood');
    setIsPlaying(false);
  };

  const handleBackToPreferences = () => {
    setCurrentView('preferences');
    setIsPlaying(false);
    setUserPreferences(null);
  };

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <MusicBoxLogo size="xl" />
            <div className="text-muted-foreground">Conectando con Music Box...</div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              <span>Verificando sesión</span>
            </div>
            {loadingTimeout && (
              <div className="text-center text-xs text-amber-500 mt-4">
                La conexión está tardando más de lo esperado...
              </div>
            )}
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  // Si no está autenticado, mostrar formulario de login
  if (!isAuthenticated) {
    // Provide a local demo mode to simplify testing without Supabase auth
    const canUseDemo = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || import.meta.env.DEV);

    const startDemo = async () => {
      const demoUser = { email: 'demo@local', name: 'Demo' };
      setUser(demoUser);
      setIsAuthenticated(true);
      const testPrefs: UserPreferences = {
        favoriteArtists: popularArtists.slice(0, 6).map(a => ({ name: a.name })),
        favoriteGenres: []
      };
      setUserPreferences(testPrefs);
      setCurrentView('mood');
      setIsPreloadingTracks(true);
      try {
        let favTracks = await getTracksForFavoriteArtistsAsync(testPrefs, 12);
        if (!favTracks || !favTracks.length) favTracks = await getTracksForFavoriteArtistsAsync(testPrefs, 30);
        if (favTracks && favTracks.length) {
          setFavoriteArtistTracks(favTracks.slice(0, 10));
          setCurrentTrack(favTracks[0]);
          setCurrentTrackIndex(0);
          setCurrentView('player');
          setIsPlaying(true);
        }
      } catch (e) { console.warn('Demo: failed to fetch fav tracks', e); }
      finally { setIsPreloadingTracks(false); }
    };

    return (
      <ErrorBoundary>
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-full max-w-md">
            <AuthForm onAuthSuccess={handleAuthSuccess} />
            {canUseDemo && (
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground mb-2">¿Quieres probar sin iniciar sesión?</p>
                <Button onClick={startDemo} className="w-full">Usar demo (sin login)</Button>
              </div>
            )}
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  if (currentView === 'preferences') {
    return (
      <ErrorBoundary>
        <UserPreferencesSelector onPreferencesComplete={handlePreferencesComplete} />
      </ErrorBoundary>
    );
  }

  if (currentView === 'mood') {
    return (
      <ErrorBoundary>
        <MoodSelector onSelectionComplete={handleMoodSelection} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Toaster />
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-primary/20 shadow-lg shadow-primary/5">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToMoodSelector}
                  className="text-muted-foreground hover:text-accent hover:bg-accent/10 transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <MusicBoxLogo size="3xl" />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  Hola, <span className="text-primary">{user?.name}</span>
                </div>
                
                <Button
                  variant="ghost"
                  onClick={handleBackToPreferences}
                  className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                >
                  Cambiar preferencias
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-8">
          
          <div className="grid lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Music Player */}
            <div className="flex justify-center">
              {currentTrack && (
                <div style={{ position: 'relative', width: '100%', maxWidth: 520 }}>
                  {isPreloadingTracks && (
                    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)', borderRadius: 12 }}>
                      <div className="loader">Cargando pistas...</div>
                    </div>
                  )}
                  <MusicPlayer
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    onPlayPause={handlePlayPause}
                    onNext={handleNext}
                    onPrevious={handlePrevious}
                    playlist={getAllTracks()}
                  />
                </div>
              )}
            </div>

            {/* Playlist */}
            <div className="flex justify-center">
              {(!favoriteArtistTracks || favoriteArtistTracks.length === 0) && !isPreloadingTracks ? (
                <div className="w-full max-w-md">
                  <div className="card p-6 rounded-md">
                    <div className="text-lg font-semibold mb-2">No se encontraron previews</div>
                    <div className="text-sm text-muted-foreground mb-4">No hemos encontrado previews para tus artistas favoritos. Puedes ajustar tus preferencias para mejorar los resultados.</div>
                    <div>
                      <button className="preload-cta" onClick={() => setCurrentView('preferences')}>Cambiar preferencias</button>
                    </div>
                  </div>
                </div>
              ) : (
                <PlaylistView
                  favoriteArtistTracks={favoriteArtistTracks}
                  otherTracks={otherTracks}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onTrackSelect={handleTrackSelect}
                  moodDescription={getMoodDescription(selectedMood, selectedActivity)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}