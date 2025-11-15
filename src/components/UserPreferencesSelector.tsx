import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { MusicBoxLogo } from './MusicBoxLogo';
import { Check, ChevronRight, Search, X } from 'lucide-react';
import { popularArtists, musicGenres, FavoriteArtist, UserPreferences } from '../utils/musicData';
import { searchTracksByArtist, searchTracksByTerm, ITunesTrack } from '../utils/itunes';
import { postItunesCache, getItunesCache } from '../utils/userPreferences';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';

interface UserPreferencesSelectorProps {
  onPreferencesComplete: (preferences: UserPreferences) => void;
}

export function UserPreferencesSelector({ onPreferencesComplete }: UserPreferencesSelectorProps) {
  const [currentStep, setCurrentStep] = useState<'artists' | 'genres' | 'search'>('artists');

  const [artistSearch, setArtistSearch] = useState('');
  const [itunesResults, setItunesResults] = useState<ITunesTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedArtists, setSelectedArtists] = useState<FavoriteArtist[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);

  const [genreSearch, setGenreSearch] = useState('');

  // Track search (buscar canciones en iTunes)
  const [trackSearch, setTrackSearch] = useState('');
  const [trackResults, setTrackResults] = useState<ITunesTrack[]>([]);
  const [isTrackSearching, setIsTrackSearching] = useState(false);

  const { playUrl } = useAudioPlayer();
  const [playingPreviewFor, setPlayingPreviewFor] = useState<string | null>(null);

  // Filter popular artists by search term
  const filteredPopular = useMemo(() => {
    if (!artistSearch.trim()) return popularArtists;
    const q = artistSearch.toLowerCase();
    return popularArtists.filter(a => a.name.toLowerCase().includes(q) || a.genre.some(g => g.toLowerCase().includes(q)));
  }, [artistSearch]);

  // Debounced track search (search by term)
  useEffect(() => {
    let canceled = false;
    if (!trackSearch.trim()) {
      setTrackResults([]);
      setIsTrackSearching(false);
      return;
    }
    setIsTrackSearching(true);
    const id = setTimeout(() => {
      (async () => {
        try {
          const res = await searchTracksByTerm(trackSearch, 25);
          if (canceled) return;
          setTrackResults(res);
        } catch (e) {
          if (!canceled) setTrackResults([]);
        } finally {
          if (!canceled) setIsTrackSearching(false);
        }
      })();
    }, 350);
    return () => { canceled = true; clearTimeout(id); setIsTrackSearching(false); };
  }, [trackSearch]);

  // Debounced iTunes search
  useEffect(() => {
    let canceled = false;
    if (!artistSearch.trim()) {
      setItunesResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const id = setTimeout(() => {
      (async () => {
        try {
          const res = await searchTracksByArtist(artistSearch, 12);
          if (canceled) return;
          setItunesResults(res);
        } catch (e) {
          if (!canceled) setItunesResults([]);
        } finally {
          if (!canceled) setIsSearching(false);
        }
      })();
    }, 350);
    return () => { canceled = true; clearTimeout(id); setIsSearching(false); };
  }, [artistSearch]);

  const toggleArtist = async (name: string, artwork?: string | null) => {
    const exists = selectedArtists.find(a => a.name === name);
    if (exists) {
      setSelectedArtists(prev => prev.filter(p => p.name !== name));
      return;
    }

    // Try cached metadata
    let cached = null;
    try { cached = await getItunesCache(name); } catch (e) { cached = null; }

    if (cached) {
      setSelectedArtists(prev => [...prev, {
        name,
        artworkUrl: cached.artworkUrl ?? artwork ?? null,
        itunesTrackId: cached.itunesTrackId ?? null,
        previewUrl: cached.previewUrl ?? null
      }] );
      return;
    }

    // Fallback: query iTunes for a preview
    try {
      // broaden the search to increase chances of finding previews
      let results = await searchTracksByArtist(name, 50);
      if (!results || !results.length) {
        // try a more generic search by term
        results = await searchTracksByTerm(name, 50);
      }
      const match = results.find(r => r.previewUrl) || results[0];
      const obj: FavoriteArtist = { name, artworkUrl: artwork ?? (match?.artworkUrl100 ?? null) };
      if (match) {
        obj.itunesTrackId = match.trackId ?? null;
        obj.previewUrl = match.previewUrl ?? null;
      }
      setSelectedArtists(prev => [...prev, obj]);
      // Post cache (fire and forget)
      try { await postItunesCache(obj); } catch (e) { /* ignore */ }
    } catch (e) {
      setSelectedArtists(prev => [...prev, { name, artworkUrl: artwork ?? null }]);
    }
  };

  const toggleGenre = (id: string) => {
    setSelectedGenres(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const filteredGenres = useMemo(() => {
    if (!genreSearch.trim()) return musicGenres;
    const q = genreSearch.toLowerCase();
    return musicGenres.filter(g => g.name.toLowerCase().includes(q));
  }, [genreSearch]);

  const canContinue = currentStep === 'artists' ? selectedArtists.length >= 3 : selectedGenres.length >= 3;

  const handleContinue = () => {
    if (currentStep === 'artists' && selectedArtists.length > 0) setCurrentStep('genres');
  };

  const handleComplete = () => {
    if (!canContinue) return;
    const prefs: UserPreferences = { favoriteArtists: selectedArtists, favoriteGenres: selectedGenres };
    onPreferencesComplete(prefs);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <MusicBoxLogo size="2xl" />
          </div>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">¡Bienvenido a Music Box!</h1>
          <p className="text-foreground/80 text-lg mb-8">Selecciona tus artistas y géneros favoritos para personalizar tus recomendaciones.</p>
        </div>

        <Card className="bg-card/90 backdrop-blur-sm border-primary/30 shadow-xl shadow-primary/10">
          <CardHeader>
            <CardTitle className="text-primary flex items-center gap-3 text-2xl">
              <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center text-2xl">🎤</div>
              {currentStep === 'artists' ? 'Selecciona tus artistas favoritos' : 'Selecciona tus géneros favoritos'}
              <Badge variant="secondary" className="text-sm bg-accent/20 text-accent border-accent/30 ml-2">
                {currentStep === 'artists' ? `${selectedArtists.length} seleccionados` : `${selectedGenres.length} seleccionados`}
              </Badge>
            </CardTitle>
            <CardDescription className="text-foreground/70 text-lg">
              {currentStep === 'artists'
                ? 'Elige al menos 3 artistas. Puedes buscar por nombre y usar resultados de iTunes.'
                : 'Elige al menos 3 géneros para afinar tus recomendaciones.'}
            </CardDescription>

            {currentStep === 'search' && (
              <div className="absolute right-3 top-3">
                <Button variant="ghost" size="sm" onClick={() => setCurrentStep('artists')}>Volver</Button>
              </div>
            )}

            {currentStep === 'artists' && (
              <div className="relative mt-4">
                <div className="absolute right-3 top-3">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep('search')}>Buscar música</Button>
                </div>
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <div className="flex items-center">
                  <Input
                    placeholder="Buscar artista por nombre..."
                    value={artistSearch}
                    onChange={(e) => setArtistSearch((e.target as HTMLInputElement).value)}
                    className="pl-10 pr-2"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && artistSearch.trim()) {
                        e.preventDefault();
                        toggleArtist(artistSearch.trim());
                        setArtistSearch('');
                      }
                    }}
                  />
                  <div className="ml-2">
                    <Button onClick={() => { if (artistSearch.trim()) { toggleArtist(artistSearch.trim()); setArtistSearch(''); } }} disabled={!artistSearch.trim()}>Agregar</Button>
                  </div>
                  {artistSearch && (
                    <Button variant="ghost" size="icon" className="ml-2 w-6 h-6" onClick={() => setArtistSearch('')}>
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                {isSearching && <p className="text-sm text-muted-foreground mt-2">Buscando artistas en iTunes...</p>}
                {!isSearching && artistSearch.trim() && itunesResults.length === 0 && (
                  <p className="text-sm text-muted-foreground mt-2">No se encontraron resultados en iTunes. Puedes agregar el artista usando el botón "Agregar".</p>
                )}

                {/* Autocomplete dropdown for iTunes results */}
                {!isSearching && itunesResults.length > 0 && (
                  <div className="mt-2 rounded-md border border-border/20 bg-card/80 shadow-sm max-h-64 overflow-y-auto">
                    {itunesResults.map(it => (
                      <div key={`${it.artistName}-${it.trackId}`} className="p-2 flex items-center gap-3 hover:bg-primary/5 cursor-pointer" onClick={() => { toggleArtist(it.artistName, it.artworkUrl100); setArtistSearch(''); setItunesResults([]); }}>
                        <div className="w-10 h-10 rounded overflow-hidden">
                          <ImageWithFallback src={it.artworkUrl100} alt={it.artistName} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">{it.artistName}</div>
                          <div className="text-xs text-muted-foreground">{it.trackName}</div>
                        </div>
                        <div>
                          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); toggleArtist(it.artistName, it.artworkUrl100); setArtistSearch(''); setItunesResults([]); }}>Agregar</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardHeader>

          <CardContent>
            {currentStep === 'artists' ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6 max-h-96 overflow-y-auto">
                  {filteredPopular.map(artist => {
                    const isSelected = selectedArtists.some(a => a.name === artist.name);
                    return (
                      <div key={artist.id} className={`relative cursor-pointer transition-all ${isSelected ? 'scale-105' : 'hover:scale-102'}`} onClick={() => toggleArtist(artist.name, artist.imageUrl)}>
                        <div className={`relative rounded-xl overflow-hidden border-2 transition-all ${isSelected ? 'border-primary shadow-lg' : 'border-border/30 hover:border-primary/50'}`}>
                          <div className="aspect-square">
                            <ImageWithFallback src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" />
                          </div>
                          {isSelected && (
                            <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent flex items-center justify-center">
                              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-lg">
                                <Check className="w-6 h-6 text-primary-foreground" />
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="text-center mt-2">
                          <p className="font-medium truncate">{artist.name}</p>
                          <p className="text-xs text-muted-foreground">{artist.genre.join(', ')}</p>
                        </div>
                      </div>
                    );
                  })}

                  {itunesResults.map(it => {
                    const isSelected = selectedArtists.some(a => a.name === it.artistName);
                    return (
                      <div key={`${it.artistName}-${it.trackId}`} className={`relative cursor-pointer transition-all ${isSelected ? 'scale-105' : 'hover:scale-102'}`} onClick={() => toggleArtist(it.artistName, it.artworkUrl100)}>
                        <div className={`relative rounded-xl overflow-hidden border-2 transition-all ${isSelected ? 'border-primary shadow-lg' : 'border-border/30 hover:border-primary/50'}`}>
                          <div className="aspect-square">
                            <ImageWithFallback src={it.artworkUrl100} alt={it.artistName} className="w-full h-full object-cover" />
                          </div>
                          {isSelected && (
                            <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent flex items-center justify-center">
                              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-lg">
                                <Check className="w-6 h-6 text-primary-foreground" />
                              </div>
                            </div>
                          )}
                          {it.previewUrl && (
                            <button className="absolute bottom-2 right-2 bg-white/80 rounded-full p-2" onClick={(e) => { e.stopPropagation(); if (playingPreviewFor === String(it.trackId)) { playUrl(null); setPlayingPreviewFor(null); } else { playUrl(it.previewUrl ?? null); setPlayingPreviewFor(String(it.trackId)); } }}>
                              {playingPreviewFor === String(it.trackId) ? '⏸' : '▶️'}
                            </button>
                          )}
                        </div>
                        <div className="text-center mt-2">
                          <p className="font-medium truncate">{it.artistName}</p>
                          <p className="text-xs text-muted-foreground">{it.primaryGenreName}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between items-center">
                  <div />
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-muted-foreground">{selectedArtists.length < 3 ? `Selecciona ${3 - selectedArtists.length} artista(s) más` : 'Listo para continuar'}</p>
                    <Button onClick={handleContinue} disabled={selectedArtists.length < 1} className="gap-2">Continuar<ChevronRight className="w-4 h-4" /></Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="relative mb-4">
                  <Input placeholder="Buscar género..." value={genreSearch} onChange={(e) => setGenreSearch((e.target as HTMLInputElement).value)} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-6 max-h-96 overflow-y-auto">
                  {filteredGenres.map(genre => {
                    const isSelected = selectedGenres.includes(genre.id);
                    return (
                      <Button key={genre.id} variant={isSelected ? 'default' : 'outline'} className={`h-auto p-6 flex flex-col items-center gap-3 transition-all relative border-2 ${isSelected ? 'bg-accent/80 border-accent shadow-lg text-accent-foreground' : 'border-border/30 hover:border-accent/50 hover:bg-accent/5'}`} onClick={() => toggleGenre(genre.id)}>
                        <span className="text-3xl">{genre.icon}</span>
                        <span className="font-semibold">{genre.name}</span>
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-accent-foreground/20 rounded-full flex items-center justify-center"><Check className="w-4 h-4" /></div>
                        )}
                      </Button>
                    );
                  })}
                </div>

                <div className="flex justify-between items-center">
                  <Button variant="ghost" onClick={() => setCurrentStep('artists')} className="gap-2">← Atrás</Button>
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-muted-foreground">{selectedGenres.length < 3 ? `Selecciona ${3 - selectedGenres.length} género(s) más` : '¡Excelente! Listo para comenzar'}</p>
                    <Button onClick={handleComplete} disabled={!canContinue} className="gap-2">¡Empezar!<ChevronRight className="w-4 h-4" /></Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default UserPreferencesSelector;
