import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './info';

// Helper to read environment variables in both Deno and Node
const getEnv = (key: string): string | undefined => {
	const _global: any = globalThis as any;
	if (_global.Deno && _global.Deno.env && typeof _global.Deno.env.get === 'function') {
		return _global.Deno.env.get(key);
	}
	if (typeof process !== 'undefined' && process.env) {
		return process.env[key];
	}
	return undefined;
};

const supabaseUrl = getEnv('SUPABASE_URL') ?? `https://${projectId}.supabase.co`;
const anonKey = getEnv('PUBLIC_ANON_KEY') ?? getEnv('VITE_SUPABASE_ANON_KEY') ?? publicAnonKey;

export const SUPABASE_URL = supabaseUrl;
export const SUPABASE_ANON_KEY = anonKey;

export const supabase = createClient(supabaseUrl, anonKey);