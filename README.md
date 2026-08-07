# FactoryIQ — AI-Powered Manufacturing Intelligence & Optimization

FactoryIQ is  a full-stack smart-manufacturing dashboard that combines live telemetry, OEE analytics, predictive maintenance, quality intelligence, production optimization, energy forecasting, inventory purchasing, reports, audit trails, and a factory-data assistant.

**Live deployment:** [Open FactoryIQ](https://shivam-factoryiq-codercatchers.vercel.app)

## What this repository contains

- A Vercel runtime that serves the reviewed FactoryIQ UI release.
- An authenticated ML gateway and context-aware Factory Assistant.
- A reproducible UI export script for the compressed release stored in Supabase.
- Supabase database schema, Row Level Security policies, and Edge Function source.
- A Python/FastAPI Joblib service interface.
- Setup, deployment, architecture, security, testing, and viva documentation.

> The trained `.joblib` binary artifacts are intentionally excluded from Git. Use the currently deployed upstream model API or add authorized model files under `ml-service/models/`.

## Core modules

| Area | Capabilities |
|---|---|
| Authentication | Supabase email/password sign up/sign in, email verification, JWT validation, password recovery |
| Authorization | Public signup defaults to Employee; Admin remains server-managed; active-profile blocking and RLS |
| Operations | Machines, telemetry, alerts, maintenance work orders |
| AI | Maintenance risk, RUL, quality risk, energy forecast, production optimization |
| Management | Inventory, suppliers, purchase orders, reports, audit logs |
| Intelligence | Model Lab, feature importance, context-aware Factory Assistant |
| Deployment | Vercel frontend/API gateway, Supabase database/Edge Functions |

## Repository structure

```text
factoryiq-github-ready/
├── api/                       # Vercel serverless runtime and ML gateway
├── docs/                      # Architecture, setup, security, tests and viva guide
├── ml-service/                # FastAPI + Joblib service interface
├── scripts/                   # Reproducible UI release exporter
├── supabase/
│   ├── functions/             # Edge Function source
│   └── migrations/            # Database schema and RLS policies
├── tests/                     # Lightweight smoke checks
├── .env.example
├── package.json
└── vercel.json
```

## Quick start

1. Copy `.env.example` to `.env.local` and fill the public project values.
2. Install the Vercel CLI: `npm i -g vercel`.
3. Run `vercel dev`.
4. Open the local URL shown by Vercel.

The runtime can serve the stored UI release directly. To export the UI into a local `public/index.html`, run:

```bash
npm run export:ui
```

See [docs/SETUP.md](docs/SETUP.md) for the complete setup.

## Security model

- No passwords, service-role keys, or private secrets are committed.
- Browser requests use a Supabase publishable key; authorization is enforced by RLS.
- ML requests require a valid Supabase JWT and an active FactoryIQ profile.
- Passwords are restricted to 12–72 UTF-8 bytes and can be checked against breached-password data using k-anonymity.
- Admin-only writes are enforced in the database, not only hidden in the UI.

See [docs/SECURITY.md](docs/SECURITY.md).

## Verified status

The production release passed public signup, email-confirmation flow, authentication, role/RLS, AI, work-order, purchase-order, report, inventory-protection, cleanup, and deployment health tests. See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

## Academic note

The included model metrics and demo data are suitable for a college project demonstration. They are not a substitute for validation on a real manufacturing plant's sensor and maintenance history.
