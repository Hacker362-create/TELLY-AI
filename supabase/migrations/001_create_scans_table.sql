-- Create scans table for storing message scans
-- Run this SQL in Supabase SQL editor or via a Postgres connection

CREATE TABLE IF NOT EXISTS public.scans (
  id bigserial PRIMARY KEY,
  text text,
  result jsonb,
  created_at timestamptz DEFAULT now()
);

-- Optional index for faster queries by created_at
CREATE INDEX IF NOT EXISTS scans_created_at_idx ON public.scans (created_at DESC);
