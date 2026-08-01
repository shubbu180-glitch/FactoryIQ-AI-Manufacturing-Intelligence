# Deployment Guide

## Vercel

1. Push this repository to GitHub.
2. Import the repository into Vercel.
3. Add the variables from `.env.example` to Production and Preview environments.
4. Deploy.
5. Verify `/health`, `/api/ml`, and `/`.

Recommended production function region: choose the region closest to the Supabase project.

## Supabase

1. Apply migrations.
2. Create admin and employee Auth users.
3. Set roles in `app_metadata`, not user-editable metadata.
4. Create matching active profile rows.
5. Deploy Edge Functions.
6. Enable leaked-password protection in Supabase Auth settings when the plan supports it.
7. Run Supabase security and performance advisors.

## Git workflow

- `main`: production
- `staging`: pre-production Supabase branch
- feature branches: Vercel previews

Do not point preview deployments at the production database unless the preview is strictly read-only.

## Rollback

Vercel deployments are immutable. Promote a previously verified deployment when a release fails. Database migrations should be backward-compatible; test destructive changes on a Supabase branch first.
