// Simple client to talk to a backend that wraps ytmusicapi
// Configure the base URL via Vite env (e.g., VITE_YTMUSIC_API_BASE="http://localhost:8000")

export type YtArtist = {
  id: string;
  name: string;
  thumbnails?: { url: string }[];
};

export type YtTrack = {
  videoId: string;
  title: string;
  artists: { name: string }[];
  album?: { name?: string };
  duration_seconds?: number;
  thumbnails?: { url: string }[];
};

const BASE = import.meta.env.VITE_YTMUSIC_API_BASE || "/api/ytmusic";

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...init,
  });
  if (!res.ok) throw new Error(`ytmusic api error ${res.status}`);
  return res.json();
}

export async function searchArtists(query: string, limit = 20): Promise<YtArtist[]> {
  if (!query.trim()) return [];
  const data: any = await http<any>(`/search/artists?q=${encodeURIComponent(query)}&limit=${limit}`);
  const arr = Array.isArray(data)
    ? data
    : (data?.artists || data?.results || data?.items || []);
  return (arr || []).map((a: any) => ({
    id: String(a.id || a.browseId || a.channelId || a.artistId || a.name),
    name: String(a.name || a.artist || a.title || a.channel || ''),
    thumbnails: a.thumbnails || a.thumbnail || a.images || []
  }));
}

export async function listTrendingArtists(byGenres: string[] = [], limit = 40): Promise<YtArtist[]> {
  const params = new URLSearchParams();
  if (byGenres.length) params.set('genres', byGenres.join(','));
  params.set('limit', String(limit));
  const data: any = await http<any>(`/browse/trending-artists?${params.toString()}`);
  const arr = Array.isArray(data)
    ? data
    : (data?.artists || data?.results || data?.items || []);
  return (arr || []).map((a: any) => ({
    id: String(a.id || a.browseId || a.channelId || a.artistId || a.name),
    name: String(a.name || a.artist || a.title || a.channel || ''),
    thumbnails: a.thumbnails || a.thumbnail || a.images || []
  }));
}

export async function listGenres(): Promise<{ id: string; name: string }[]> {
  // Provided by backend or fallback to a static map
  try {
    const data: any = await http<any>(`/browse/genres`);
    if (Array.isArray(data)) return data;
    return data.genres || data.results || data.items || [];
  } catch {
    return [
      { id: 'pop', name: 'Pop' },
      { id: 'rock', name: 'Rock' },
      { id: 'hip-hop', name: 'Hip Hop' },
      { id: 'latin', name: 'Latino' },
      { id: 'electronic', name: 'Electrónica' },
    ];
  }
}

export async function getPlaylistByFilters(args: {
  artists: string[];
  genres: string[];
  moods: string[]; // e.g., [mood, activity]
  limit?: number;
}): Promise<YtTrack[]> {
  const body = JSON.stringify(args);
  const data = await http<{ tracks: YtTrack[] }>(`/playlist/from-filters`, { method: 'POST', body });
  return data.tracks || [];
}

export async function getTopTracksForArtists(artists: string[], limit = 30): Promise<YtTrack[]> {
  if (!artists.length) return [];
  const body = JSON.stringify({ artists, genres: [], moods: [], limit });
  const data = await http<{ tracks: YtTrack[] }>(`/playlist/from-filters`, { method: 'POST', body });
  return data.tracks || [];
}


