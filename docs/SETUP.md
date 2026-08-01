# Local Setup

## Requirements

- Node.js 20 or newer
- Vercel CLI
- A Supabase project
- Python 3.11+ only when running the optional local ML service

## 1. Configure environment variables

Copy `.env.example` to `.env.local` and set:

- `FACTORYIQ_SUPABASE_URL`
- `FACTORYIQ_SUPABASE_PUBLISHABLE_KEY`
- `FACTORYIQ_RELEASE_URL`
- `FACTORYIQ_UPSTREAM_ML_URL`

Never put a service-role key in browser code or commit it to Git.

## 2. Create the database

Apply `supabase/migrations/0001_factoryiq_core.sql` with the Supabase CLI or SQL editor. Apply `0002_demo_seed.sql` only for a demonstration project.

Create users in Supabase Authentication. Set `app_metadata.role` to `admin` or `employee`, then insert a matching row into `public.profiles` with the same user UUID.

## 3. Deploy Edge Functions

Deploy:

- `factoryiq-live`
- `factoryiq-password-check`

The release-serving function expects the `frontend_release_assets` rows for `factoryiq-hightech-v3`.

## 4. Export the UI locally (optional)

The Vercel runtime can proxy the stored release without creating a local file. For a local editable copy:

```bash
npm run export:ui
```

`public/index.html` is ignored by Git because it is generated from the reviewed release.

## 5. Run locally

```bash
vercel dev
```

Open the displayed URL and sign in with a Supabase account that has a matching active profile.

## 6. Optional Python ML service

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

Place authorized Joblib files inside `ml-service/models/`. Binary models are not committed.

## Common problems

### Login works but tables are empty

Confirm that the authenticated user's UUID exists in `profiles`, `is_active=true`, and the JWT contains `app_metadata.role`.

### `403` from database

This usually means the RLS policy correctly rejected the operation. Admin-only actions such as machine creation and inventory updates require the admin role.

### UI loads but AI fails

Check `FACTORYIQ_UPSTREAM_ML_URL`, the ML service health endpoint, and the user's access token. The gateway also rejects inactive profiles.

### Password creation returns an error

Passwords must be 12–72 UTF-8 bytes and include upper/lowercase letters, a number, and a symbol. The 72-byte maximum prevents bcrypt overflow errors.


## Enable user registration

1. Apply `supabase/migrations/0002_public_signup.sql`.
2. Keep Email provider and email confirmations enabled in Supabase Auth.
3. Set the Site URL to the deployed FactoryIQ URL and add it to Redirect URLs.
4. Configure custom SMTP before a public launch.
5. Create an account from the login page. The new account is automatically assigned Employee role.
6. Admin users can activate/deactivate profiles from **Users & Audit**.

Public registration never exposes an Admin role selector.
