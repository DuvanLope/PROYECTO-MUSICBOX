// Declarations to satisfy TypeScript for remote Deno/ESM imports used in this file
// These provide minimal any-typed exports so the monorepo TypeScript build doesn't fail.
declare module "https://deno.land/x/hono@v3.1.8/mod.ts" {
  export const Hono: any;
  const _default: any;
  export default _default;
}

declare module "https://deno.land/x/hono@v3.1.8/cors.ts" {
  export const cors: any;
  const _default: any;
  export default _default;
}

declare module "https://deno.land/x/hono@v3.1.8/logger.ts" {
  export const logger: any;
  const _default: any;
  export default _default;
}

declare module "https://esm.sh/@supabase/supabase-js@2.35.0" {
  export function createClient(...args: any[]): any;
  const _default: any;
  export default _default;
}
