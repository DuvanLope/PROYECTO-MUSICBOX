-- SQL para crear tabla itunes_cache en Supabase
-- Ejecutar en SQL Editor de Supabase o con psql

CREATE TABLE IF NOT EXISTS public.itunes_cache (
  id bigserial primary key,
  name text not null,
  itunes_track_id bigint,
  preview_url text,
  artwork_url text,
  data jsonb,
  inserted_at timestamptz default now()
);

CREATE INDEX IF NOT EXISTS idx_itunes_cache_name ON public.itunes_cache (lower(name));
