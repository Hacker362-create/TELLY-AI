-- Add soft-delete column to scans
ALTER TABLE IF EXISTS public.scans
  ADD COLUMN IF NOT EXISTS deleted boolean DEFAULT false;

CREATE INDEX IF NOT EXISTS scans_deleted_idx ON public.scans (deleted);
