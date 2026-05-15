# TELLY-AI

Fraud and scam message detection prototype built with Next.js.

## What It Does

- Scans message text via `/api/scan`.
- Uses a layered analysis strategy:
	- local trained model (`models/scam-model.json`) when available
	- OpenAI fallback when `OPENAI_API_KEY` is configured
	- deterministic heuristic fallback when neither is available
- Supports screenshot OCR through `/api/ocr` using `tesseract.js`.
- Provides a history dashboard (`/history`) with:
	- pagination
	- soft delete + undo
	- CSV export
	- demo seed action
	- model retrain queue trigger

## Tech Stack

- Next.js 13 + TypeScript
- React + Tailwind CSS + Framer Motion
- Supabase (optional persistence)
- Tesseract.js (OCR)

## Quick Start

```bash
cd /workspaces/TELLY-AI
npm install
npm run dev
```

Open http://localhost:3000.

## Environment Variables

Copy `.env.example` to `.env.local` and set values as needed.

Required only for specific features:

- `OPENAI_API_KEY`: enables OpenAI-backed analysis in `/api/scan`.
- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`: enables client history queries.
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`: enables server-side admin APIs and scan persistence.
- `SUPABASE_DB_URL`: used by migration/seeding scripts.

## Scripts

- `npm run dev`: start development server
- `npm run build`: production build
- `npm run start`: start production server
- `npm run lint`: run ESLint
- `npm run migrate:supabase`: run SQL migration script
- `npm run train:model`: train local scam model

## API Endpoints

- `POST /api/scan`: scan text for scam risk
- `POST /api/ocr`: OCR text extraction from image data URL
- `POST /api/admin/seed`: insert demo scan rows (requires service role)
- `POST /api/admin/delete`: soft-delete scan by id (requires service role)
- `POST /api/admin/restore`: restore soft-deleted scan by id (requires service role)
- `GET /api/admin/export`: export scans CSV (requires service role)
- `POST /api/admin/retrain`: queue local model retraining

## Supabase Migration

Run migration SQL in either of these ways:

1. Execute `supabase/migrations/001_create_scans_table.sql` and `supabase/migrations/002_add_deleted_column.sql` in the Supabase SQL editor.
2. Use the helper script:

```bash
export SUPABASE_DB_URL="postgresql://user:password@db.host:5432/postgres"
npm run migrate:supabase
```

## Deployment Notes

- Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only.
- OCR with `tesseract.js` can increase cold start time in serverless environments.
