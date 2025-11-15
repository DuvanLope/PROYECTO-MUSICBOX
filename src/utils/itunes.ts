// Simple iTunes Search API helper (no API key required)
export interface ITunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string;
  artworkUrl100: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

export async function searchTracksByArtist(artist: string, limit = 50): Promise<ITunesTrack[]> {
  const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '');

  const trySearch = async (url: string): Promise<any[]> => {
    const res = await fetch(url);
    const json = await res.json();
    return json.results || [];
  };

  // Strategy A: search for the artist entity to get an artistId, then lookup songs by artistId
  try {
    const q = encodeURIComponent(artist);
    const artistSearchUrl = `https://itunes.apple.com/search?term=${q}&entity=musicArtist&attribute=artistTerm&limit=5`;
    const artistResults = await trySearch(artistSearchUrl);
    if (artistResults && artistResults.length) {
      const found = artistResults[0];
      const artistId = found.artistId;
      if (artistId) {
        const lookupUrl = `https://itunes.apple.com/lookup?id=${artistId}&entity=song&limit=${limit}`;
        const songs = await trySearch(lookupUrl);
        if (songs && songs.length) {
          return songs.map((r: any) => ({
            trackId: r.trackId,
            trackName: r.trackName,
            artistName: r.artistName,
            collectionName: r.collectionName,
            artworkUrl100: r.artworkUrl100,
            previewUrl: r.previewUrl,
            trackTimeMillis: r.trackTimeMillis,
            primaryGenreName: r.primaryGenreName,
          }));
        }
      }
    }
  } catch (e) {
    // ignore and continue to other strategies
  }

  // Strategy B: try artist term search and normalized variants
  try {
    const results = await trySearch(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&attribute=artistTerm&limit=${limit}`);
    if (results && results.length) return results.map((r: any) => ({
      trackId: r.trackId,
      trackName: r.trackName,
      artistName: r.artistName,
      collectionName: r.collectionName,
      artworkUrl100: r.artworkUrl100,
      previewUrl: r.previewUrl,
      trackTimeMillis: r.trackTimeMillis,
      primaryGenreName: r.primaryGenreName,
    }));
  } catch (e) {}

  try {
    const normalized = normalize(artist);
    if (normalized !== artist) {
      const results = await trySearch(`https://itunes.apple.com/search?term=${encodeURIComponent(normalized)}&entity=song&attribute=artistTerm&limit=${limit}`);
      if (results && results.length) return results.map((r: any) => ({
        trackId: r.trackId,
        trackName: r.trackName,
        artistName: r.artistName,
        collectionName: r.collectionName,
        artworkUrl100: r.artworkUrl100,
        previewUrl: r.previewUrl,
        trackTimeMillis: r.trackTimeMillis,
        primaryGenreName: r.primaryGenreName,
      }));
    }
  } catch (e) {}

  // Strategy C: fallback to generic term searches
  try {
    const generic = await trySearch(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&limit=${limit}`);
    if (generic && generic.length) return generic.map((r: any) => ({
      trackId: r.trackId,
      trackName: r.trackName,
      artistName: r.artistName,
      collectionName: r.collectionName,
      artworkUrl100: r.artworkUrl100,
      previewUrl: r.previewUrl,
      trackTimeMillis: r.trackTimeMillis,
      primaryGenreName: r.primaryGenreName,
    }));
  } catch (e) {}

  // Final fallback: try appending 'songs'
  try {
    const withSongs = await trySearch(`https://itunes.apple.com/search?term=${encodeURIComponent(artist + ' songs')}&entity=song&limit=${limit}`);
    if (withSongs && withSongs.length) return withSongs.map((r: any) => ({
      trackId: r.trackId,
      trackName: r.trackName,
      artistName: r.artistName,
      collectionName: r.collectionName,
      artworkUrl100: r.artworkUrl100,
      previewUrl: r.previewUrl,
      trackTimeMillis: r.trackTimeMillis,
      primaryGenreName: r.primaryGenreName,
    }));
  } catch (e) {}

  return [];
}

export async function searchTracksByTerm(term: string, limit = 10): Promise<ITunesTrack[]> {
  const q = encodeURIComponent(term);
  const url = `https://itunes.apple.com/search?term=${q}&entity=song&limit=${limit}`;
  const res = await fetch(url);
  const json = await res.json();
  return (json.results || []).map((r: any) => ({
    trackId: r.trackId,
    trackName: r.trackName,
    artistName: r.artistName,
    collectionName: r.collectionName,
    artworkUrl100: r.artworkUrl100,
    previewUrl: r.previewUrl,
    primaryGenreName: r.primaryGenreName,
  }));
}
