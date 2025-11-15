import { Hono } from "https://deno.land/x/hono@v3.1.8/mod.ts";
import { cors } from "https://deno.land/x/hono@v3.1.8/cors.ts";
import { logger } from "https://deno.land/x/hono@v3.1.8/logger.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.35.0";
import * as kv from "./kv_store";

const app = new Hono();

// Helper to read environment variables safely in Deno or Node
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

// Initialize Supabase client
const supabase = createClient(
  getEnv('SUPABASE_URL') ?? '',
  getEnv('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-92e16306/health", (c: any) => {
  return c.json({ status: "ok" });
});


// Signup endpoint
app.post("/make-server-92e16306/signup", async (c: any) => {
  try {
    const { email, password, name } = await c.req.json();
    
    if (!email || !password || !name) {
      return c.json({ error: 'Email, password and name are required' }, 400);
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log(`Signup error: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ 
      message: 'User created successfully', 
      user: { 
        id: data.user?.id, 
        email: data.user?.email,
        name: data.user?.user_metadata?.name 
      } 
    });
  } catch (error) {
    console.log(`Server error during signup: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Save user preferences
app.post("/make-server-92e16306/preferences", async (c: any) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const preferences = await c.req.json();
    
    await kv.set(`user_preferences_${user.id}`, JSON.stringify(preferences));

    // Also store any iTunes metadata sent with preferences into kv cache
    try {
      const favs = Array.isArray(preferences.favoriteArtists) ? preferences.favoriteArtists : [];
      for (const a of favs) {
        try {
          if (a?.previewUrl || a?.itunesTrackId || a?.artworkUrl) {
            // Try to upsert into itunes_cache table
            try {
              await supabase.from('itunes_cache').upsert({
                name: a.name,
                itunes_track_id: a.itunesTrackId ?? null,
                preview_url: a.previewUrl ?? null,
                artwork_url: a.artworkUrl ?? null,
                data: a
              }, { onConflict: ['name'] });
            } catch (tblErr) {
              // fallback to kv
              await kv.set(`itunes_cache:${String(a.name)}`, JSON.stringify(a));
            }
          }
        } catch (e) {
          console.warn('Failed to cache artist metadata for', a?.name, e);
        }
      }
    } catch (e) {
      console.warn('Error processing favorite artists for cache', e);
    }
    
    return c.json({ message: 'Preferences saved successfully' });
  } catch (error) {
    console.log(`Error saving preferences: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Get user preferences
app.get("/make-server-92e16306/preferences", async (c: any) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const preferencesData = await kv.get(`user_preferences_${user.id}`);
    const preferences = preferencesData ? JSON.parse(preferencesData) : null;
    
    return c.json({ preferences });
  } catch (error) {
    console.log(`Error getting preferences: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// GET cached itunes metadata for an artist
app.get("/make-server-92e16306/itunes-cache", async (c: any) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user?.id) return c.json({ error: 'Unauthorized' }, 401);

    const artist = c.req.query('artist') || '';
    if (!artist) return c.json({ data: null });

    // Try to read from table first
    try {
      const { data: rows, error: tableErr } = await supabase.from('itunes_cache').select('data').eq('name', artist).limit(1).maybeSingle();
      if (!tableErr && rows) {
        return c.json({ data: rows.data ?? rows });
      }
    } catch (tblErr) {
      console.warn('Table read failed, falling back to kv', tblErr);
    }

    const key = `itunes_cache:${String(artist)}`;
    const cached = await kv.get(key);
    const obj = cached ? JSON.parse(cached) : null;
    return c.json({ data: obj });
  } catch (e) {
    console.log('Error fetching itunes cache:', e);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// POST cache entry for itunes metadata (body: { name, artworkUrl, itunesTrackId, previewUrl })
app.post("/make-server-92e16306/itunes-cache", async (c: any) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user?.id) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json();
    const name = body?.name;
    if (!name) return c.json({ error: 'Missing name' }, 400);

    // Try to upsert into table
    try {
      await supabase.from('itunes_cache').upsert({
        name,
        itunes_track_id: body.itunesTrackId ?? null,
        preview_url: body.previewUrl ?? null,
        artwork_url: body.artworkUrl ?? null,
        data: body
      }, { onConflict: ['name'] });
      return c.json({ message: 'Cached' });
    } catch (tblErr) {
      // fallback to kv
      const key = `itunes_cache:${String(name)}`;
      await kv.set(key, JSON.stringify(body));
      return c.json({ message: 'Cached (kv fallback)' });
    }
  } catch (e) {
    console.log('Error caching itunes metadata:', e);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Protected route example
// Interfaces para tipado
interface UserMetadata {
  name?: string | null;
  [key: string]: any;
}

interface SupabaseUser {
  id: string;
  email?: string | null;
  user_metadata?: UserMetadata | null;
}

interface SupabaseGetUserResult {
  data: { user: SupabaseUser | null };
  error: { message?: string } | null;
}

interface ProtectedResponse {
  message: string;
  user: {
    id: string;
    email?: string | null;
    name?: string | null;
  };
}

interface ErrorResponse {
  error: string;
}

app.get("/make-server-92e16306/protected", async (c: any) => {
  try {
    const accessToken: string | undefined = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    const result = await supabase.auth.getUser(accessToken) as SupabaseGetUserResult;
    const { data: { user }, error } = result;
    
    if (error || !user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    return c.json({ 
      message: 'Access granted', 
      user: { 
        id: user.id, 
        email: user.email,
        name: user.user_metadata?.name ?? null 
      } 
    });
  } catch (error) {
    console.log(`Authorization error in protected route: ${error}`);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Start server in Deno or Node environments, otherwise export the handler.
const _global: any = globalThis as any;

if (_global.Deno && typeof _global.Deno.serve === 'function') {
  // Deno environment (including Supabase Edge Functions)
  _global.Deno.serve(app.fetch);
} else if (typeof process !== 'undefined' && process.env) {
  // Node.js fallback: create an HTTP server that forwards requests to Hono's fetch handler.
  import('http').then(({ createServer }) => {
    const port = parseInt(process.env.PORT || '3000', 10);
    const server = createServer(async (req, res) => {
      try {
        const url = `http://localhost${req.url}`;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (v !== undefined) headers.set(k, String(v));
        }
        let body: Buffer | undefined;
        if (req.method === 'GET' || req.method === 'HEAD') {
          body = undefined;
        } else {
          // Read the incoming Node.js request stream into a Buffer so it's a valid BodyInit
          const chunks: Uint8Array[] = [];
          for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk));
          }
          body = Buffer.concat(chunks);
        }
        const request = new Request(url, {
          method: req.method,
          headers,
          body: body as BodyInit,
        });
        const response = await app.fetch(request);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        const arrayBuffer = await response.arrayBuffer();
        res.end(Buffer.from(arrayBuffer));
      } catch (err) {
        console.error(err);
        res.writeHead(500);
        res.end('Internal Server Error');
      }
    });
    server.listen(port, () => {
      console.log(`Server listening on http://0.0.0.0:${port}`);
    });
  }).catch(err => {
    console.error('Failed to load http module:', err);
  });
}

// Export the fetch handler so platforms that import this module can reuse it.
export default app.fetch;