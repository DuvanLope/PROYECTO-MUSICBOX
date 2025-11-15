import { supabase } from "./supabase/client";
import { projectId, publicAnonKey } from "./supabase/info";
import { UserPreferences, FavoriteArtist } from "./musicData";
import logger from './logger';

export async function saveUserPreferences(preferences: UserPreferences): Promise<boolean> {
  try {
    // Add timeout to session check
    const sessionPromise = supabase.auth.getSession();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Session check timeout')), 10000)
    );
    
    const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]) as any;
    
    if (!session?.access_token) {
      logger.warn('No active session for saving preferences');
      return false;
    }

    // Enrich favorite artists with iTunes metadata (previewUrl, trackId, artwork) when missing
    const enrichedPreferences: UserPreferences = { ...preferences };
    // Sin enriquecimiento de iTunes durante pruebas con ytmusic
    enrichedPreferences.favoriteArtists = preferences.favoriteArtists;

    // Add timeout to fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-92e16306/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify(enrichedPreferences),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.json();
      logger.warn('Error saving preferences:', error);
      return false;
    }
    logger.info('Preferences saved successfully');
    return true;
  } catch (error) {
    const e: any = error;
    if (e?.name === 'AbortError') {
      logger.warn('Save preferences request timed out');
    } else {
      logger.warn('Error saving preferences:', e);
    }
    return false;
  }
}

// Get cached itunes metadata for an artist from server-side kv
export async function getItunesCache(artistName: string): Promise<any | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession() as any;
    if (!session?.access_token) return null;
    const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-92e16306/itunes-cache?artist=${encodeURIComponent(artistName)}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${session.access_token}` }
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch (e) {
    return null;
  }
}

export async function postItunesCache(entry: any): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession() as any;
    if (!session?.access_token) return false;
    const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-92e16306/itunes-cache`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

export async function getUserPreferences(): Promise<UserPreferences | null> {
  try {
    // Add timeout to session check
    const sessionPromise = supabase.auth.getSession();
    const sessionTimeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Session check timeout')), 8000)
    );
    
    const { data: { session } } = await Promise.race([sessionPromise, sessionTimeoutPromise]) as any;
    
    if (!session?.access_token) {
      logger.warn('No active session for getting preferences');
      return null;
    }

    // Add timeout to fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-92e16306/preferences`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.access_token}`
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.text(); // Use text() instead of json() to avoid parsing errors
      logger.warn('Error getting preferences:', error);
      return null;
    }

    const result = await response.json();
    return result.preferences;
  } catch (error) {
    const e: any = error;
    if (e?.name === 'AbortError') {
      logger.warn('Get preferences request timed out');
    } else {
      logger.warn('Error getting preferences:', e);
    }
    return null;
  }
}