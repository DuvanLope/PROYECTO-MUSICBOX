import logger from './logger';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  previewUrl?: string; // URL to audio preview when available
  youtubeVideoId?: string; // Optional YouTube video id for playback via IFrame
  mood: string[];
  activity: string[];
  genre: string;
}

export interface Artist {
  id: string;
  name: string;
  genre: string[];
  imageUrl: string;
  trackCount: number;
}

export interface FavoriteArtist {
  name: string;
  artworkUrl?: string | null;
  itunesTrackId?: number | null;
  previewUrl?: string | null;
}

export interface UserPreferences {
  favoriteArtists: FavoriteArtist[];
  favoriteGenres: string[];
  selectedMood?: string;
  selectedActivity?: string;
}

import { searchTracksByArtist, searchTracksByTerm } from './itunes';

// Try to enrich local Track objects with previewUrl from iTunes (best-effort)
async function enrichRecommendationsWithItunes(tracks: Track[]): Promise<Track[]> {
  try {
    const enriched: Track[] = [];
    for (const t of tracks) {
      // Search by artist + title
      const term = `${t.artist} ${t.title}`;
      const results = await searchTracksByTerm(term, 3);
      const match = results.find(r => r.previewUrl);
      enriched.push({ ...t, previewUrl: match?.previewUrl });
    }
    return enriched;
  } catch (e) {
    logger.warn('iTunes enrichment failed', e);
    return tracks;
  }
}

// Lista de artistas populares
export const popularArtists: Artist[] = [
  {
    id: "artist-1",
    name: "Billie Eilish",
    genre: ["Pop", "Alternative"],
    imageUrl: "https://images.unsplash.com/photo-1639147378723-0d11756b9b7b?w=300&h=300&fit=crop&crop=face",
    trackCount: 45
  },
  {
    id: "artist-2", 
    name: "Bad Bunny",
    genre: ["Reggaeton", "Latin"],
    imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop&crop=face",
    trackCount: 120
  },
  {
    id: "artist-3",
    name: "Taylor Swift",
    genre: ["Pop", "Country"],
    imageUrl: "https://images.unsplash.com/photo-1580477667995-2b94f01c9516?w=300&h=300&fit=crop&crop=face",
    trackCount: 200
  },
  {
    id: "artist-4",
    name: "The Weeknd",
    genre: ["R&B", "Pop"],
    imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&h=300&fit=crop&crop=face",
    trackCount: 85
  },
  {
    id: "artist-5",
    name: "Ed Sheeran",
    genre: ["Pop", "Folk"],
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=face",
    trackCount: 90
  },
  {
    id: "artist-6",
    name: "Dua Lipa",
    genre: ["Pop", "Dance"],
    imageUrl: "https://images.unsplash.com/photo-1494790108755-2616c96960c4?w=300&h=300&fit=crop&crop=face",
    trackCount: 55
  },
  {
    id: "artist-7",
    name: "Drake",
    genre: ["Hip Hop", "R&B"],
    imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
    trackCount: 180
  },
  {
    id: "artist-8",
    name: "Ariana Grande",
    genre: ["Pop", "R&B"],
    imageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=300&fit=crop&crop=face",
    trackCount: 75
  },
  {
    id: "artist-9",
    name: "Harry Styles",
    genre: ["Pop", "Rock"],
    imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop&crop=face",
    trackCount: 40
  },
  {
    id: "artist-10",
    name: "Olivia Rodrigo",
    genre: ["Pop", "Alternative"],
    imageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop&crop=face",
    trackCount: 25
  },
  {
    id: "artist-11",
    name: "Bruno Mars",
    genre: ["Pop", "Funk"],
    imageUrl: "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=300&h=300&fit=crop&crop=face",
    trackCount: 65
  },
  {
    id: "artist-12",
    name: "Adele",
    genre: ["Pop", "Soul"],
    imageUrl: "https://images.unsplash.com/photo-1494790108755-2616c96960c4?w=300&h=300&fit=crop&crop=face",
    trackCount: 50
  },
  {
    id: "artist-13",
    name: "Post Malone",
    genre: ["Hip Hop", "Pop"],
    imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
    trackCount: 95
  },
  {
    id: "artist-14",
    name: "Rosalía",
    genre: ["Latin", "Flamenco"],
    imageUrl: "https://images.unsplash.com/photo-1494790108755-2616c96960c4?w=300&h=300&fit=crop&crop=face",
    trackCount: 40
  },
  {
    id: "artist-15",
    name: "Justin Bieber",
    genre: ["Pop", "R&B"],
    imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop&crop=face",
    trackCount: 150
  },
  {
    id: "artist-16",
    name: "Lady Gaga",
    genre: ["Pop", "Dance"],
    imageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=300&fit=crop&crop=face",
    trackCount: 80
  },
  {
    id: "artist-17",
    name: "Eminem",
    genre: ["Hip Hop", "Rap"],
    imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
    trackCount: 200
  },
  {
    id: "artist-18",
    name: "Coldplay",
    genre: ["Rock", "Alternative"],
    imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop&crop=face",
    trackCount: 120
  },
  {
    id: "artist-19",
    name: "BTS",
    genre: ["K-Pop", "Pop"],
    imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop&crop=face",
    trackCount: 150
  },
  {
    id: "artist-20",
    name: "Shakira",
    genre: ["Latin", "Pop"],
    imageUrl: "https://images.unsplash.com/photo-1494790108755-2616c96960c4?w=300&h=300&fit=crop&crop=face",
    trackCount: 100
  }
];

// Géneros musicales populares
export const musicGenres = [
  { id: "pop", name: "Pop", icon: "🎵" },
  { id: "rock", name: "Rock", icon: "🎸" },
  { id: "hip-hop", name: "Hip Hop", icon: "🎤" },
  { id: "r-b", name: "R&B", icon: "💫" },
  { id: "latin", name: "Música Latina", icon: "💃" },
  { id: "electronic", name: "Electrónica", icon: "🎛️" },
  { id: "indie", name: "Indie", icon: "🎭" },
  { id: "classical", name: "Clásica", icon: "🎼" },
  { id: "jazz", name: "Jazz", icon: "🎺" },
  { id: "folk", name: "Folk", icon: "🪕" },
  { id: "reggaeton", name: "Reggaeton", icon: "🔥" },
  { id: "country", name: "Country", icon: "🤠" },
  { id: "rap", name: "Rap", icon: "🎯" },
  { id: "funk", name: "Funk", icon: "🕺" },
  { id: "soul", name: "Soul", icon: "✨" },
  { id: "blues", name: "Blues", icon: "🎹" },
  { id: "metal", name: "Metal", icon: "⚡" },
  { id: "punk", name: "Punk", icon: "🔊" },
  { id: "reggae", name: "Reggae", icon: "🌴" },
  { id: "k-pop", name: "K-Pop", icon: "🌟" },
  { id: "alternative", name: "Alternative", icon: "🎪" },
  { id: "dance", name: "Dance", icon: "🪩" },
  { id: "ambient", name: "Ambient", icon: "🌊" },
  { id: "flamenco", name: "Flamenco", icon: "💃🏻" }
];

export const musicDatabase: Track[] = [];

export const getMoodDescription = (mood: string, activity: string): string => {
  const descriptions: Record<string, Record<string, string>> = {
    happy: {
      workout: "¡Música alegre y motivadora para tu rutina de ejercicio!",
      travel: "Canciones positivas perfectas para tu viaje",
      home: "Melodías felices para alegrar tu hogar",
      work: "Música optimista para un día productivo"
    },
    energetic: {
      workout: "¡Beats potentes para maximizar tu entrenamiento!",
      travel: "Ritmos energéticos para un viaje dinámico",
      home: "Música vibrante para energizar tu espacio",
      work: "Sonidos estimulantes para mantenerte activo"
    },
    relaxed: {
      workout: "Música tranquila para ejercicio de relajación",
      travel: "Melodías suaves para un viaje sereno",
      home: "Sonidos calmantes para tu momento de paz",
      work: "Música relajante para concentrarte sin estrés"
    },
    melancholic: {
      workout: "Música reflexiva para ejercicio contemplativo",
      travel: "Melodías nostálgicas para tu jornada",
      home: "Sonidos melancólicos para momentos introspectivos",
      work: "Música contemplativa para trabajo profundo"
    }
  };

  return descriptions[mood]?.[activity] || "Música personalizada para ti";
};

export const getRecommendedTracks = (mood: string, activity: string): Track[] => {
  // Filtrar canciones que coincidan con el estado de ánimo Y la actividad
  const exactMatches = musicDatabase.filter(track => 
    track.mood.includes(mood) && track.activity.includes(activity)
  );

  // Si no hay coincidencias exactas, buscar por estado de ánimo
  const moodMatches = musicDatabase.filter(track => 
    track.mood.includes(mood)
  );

  // Si tampoco hay coincidencias por estado de ánimo, buscar por actividad
  const activityMatches = musicDatabase.filter(track => 
    track.activity.includes(activity)
  );

  // Priorizar coincidencias exactas, luego por estado de ánimo, luego por actividad
  const recommendations = [
    ...exactMatches,
    ...moodMatches.filter(track => !exactMatches.includes(track)),
    ...activityMatches.filter(track => !exactMatches.includes(track) && !moodMatches.includes(track))
  ];

  // Si aún no hay suficientes canciones, agregar canciones aleatorias
  // Sin base local; no hay relleno

  return recommendations.slice(0, 8);
};

// Función para obtener recomendaciones basadas en preferencias del usuario
export const getPersonalizedRecommendations = (
  mood: string, 
  activity: string, 
  userPreferences: UserPreferences
): { favoriteArtistTracks: Track[], otherRecommendations: Track[] } => {
  const allRecommendations = getRecommendedTracks(mood, activity);
  
  // Separar canciones de artistas favoritos
  const favoriteArtistNames = userPreferences.favoriteArtists.map(a => a.name).filter(Boolean);
  
  const favoriteArtistTracks = allRecommendations.filter(track =>
    favoriteArtistNames.some(artistName => 
      track.artist.toLowerCase().includes(artistName?.toLowerCase() || '')
    )
  );
  
  // Otras recomendaciones (no de artistas favoritos)
  const otherRecommendations = allRecommendations.filter(track =>
    !favoriteArtistTracks.includes(track)
  );
  
  // Si hay muy pocas de artistas favoritos, agregar más canciones de esos artistas
  if (favoriteArtistTracks.length < 3) {
    const additionalFavoriteTracks = musicDatabase.filter(track =>
      favoriteArtistNames.some(artistName => 
        track.artist.toLowerCase().includes(artistName?.toLowerCase() || '')
      ) && !favoriteArtistTracks.includes(track)
    ).slice(0, 3 - favoriteArtistTracks.length);
    
    favoriteArtistTracks.push(...additionalFavoriteTracks);
  }
  // Priorizar pistas que tengan previewUrl para mejorar la experiencia de reproducción
  const sortByPreview = (a: Track, b: Track) => {
    const aHas = !!a.previewUrl;
    const bHas = !!b.previewUrl;
    if (aHas === bHas) return 0;
    return aHas ? -1 : 1;
  };

  const favSlice = favoriteArtistTracks.slice(0, 5).sort(sortByPreview);
  const otherSlice = otherRecommendations.slice(0, 8).sort(sortByPreview);

  return {
    favoriteArtistTracks: favSlice,
    otherRecommendations: otherSlice
  };
};

// Async version that attempts to fetch previews from iTunes
export const getPersonalizedRecommendationsAsync = async (
  mood: string,
  activity: string,
  userPreferences: UserPreferences
): Promise<{ favoriteArtistTracks: Track[], otherRecommendations: Track[] }> => {
  const base = getPersonalizedRecommendations(mood, activity, userPreferences);
  const fav = await enrichRecommendationsWithItunes(base.favoriteArtistTracks);
  const other = await enrichRecommendationsWithItunes(base.otherRecommendations);
  return { favoriteArtistTracks: fav, otherRecommendations: other };
};

// Return tracks matching user's favorite artists (ignores mood/activity)
export const getTracksForFavoriteArtistsAsync = async (userPreferences: UserPreferences, perArtistLimit = 12): Promise<Track[]> => {
  if (!userPreferences || !userPreferences.favoriteArtists) return [];
  const favoriteArtistNames = userPreferences.favoriteArtists.map(a => a.name).filter(Boolean);
  const tracks: Track[] = [];

  for (const artistName of favoriteArtistNames) {
    try {
      // Query iTunes with a larger limit to increase chances of finding previews
    const itResults = await searchTracksByArtist(artistName, perArtistLimit);
    logger.debug('[musicData] iTunes results for', artistName, itResults?.length);
  const previewCount = itResults.filter(r => !!r.previewUrl).length;
  logger.debug('[musicData] iTunes previews for', artistName, previewCount, '/', itResults?.length);

      // Prefer tracks that have previewUrl
      const withPreview = itResults.filter(r => !!r.previewUrl);
      const chosen = withPreview.length ? withPreview : itResults;

      for (const r of chosen) {
        const id = r.trackId ? String(r.trackId) : `${artistName}-${r.trackName}`;
        tracks.push({
          id,
          title: r.trackName || r.collectionName || 'Desconocido',
          artist: r.artistName || artistName,
          album: r.collectionName || '',
          duration: Math.round(((r.trackTimeMillis ?? 180000) as number) / 1000),
          coverUrl: r.artworkUrl100 || '',
          previewUrl: r.previewUrl ?? undefined,
          mood: [],
          activity: [],
          genre: r.primaryGenreName || ''
        });
      }
    } catch (e) {
      logger.warn('Failed to fetch tracks for', artistName, e);
      continue;
    }
  }

  // Deduplicate by track id and prioritize previewUrl
  const unique: Record<string, Track> = {};
  for (const tr of tracks) {
    // If an entry exists and current has preview while stored doesn't, replace
    const existing = unique[tr.id];
    if (!existing) {
      unique[tr.id] = tr;
    } else if (!existing.previewUrl && tr.previewUrl) {
      unique[tr.id] = tr;
    }
  }

  const result = Object.values(unique);
  // Sort so previewable tracks appear first
  result.sort((a, b) => (b.previewUrl ? 1 : 0) - (a.previewUrl ? 1 : 0));
  return result.slice(0, 50);
};