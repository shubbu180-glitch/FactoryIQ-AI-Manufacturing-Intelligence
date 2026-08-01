# FactoryIQ Architecture

## System overview

```mermaid
flowchart LR
    U[Admin / Employee Browser] --> V[Vercel UI Runtime]
    V --> A[Supabase Auth]
    V --> R[Supabase REST + RLS]
    V --> RT[Supabase Realtime]
    V --> G[Vercel /api/ml Gateway]
    G --> A
    G --> R
    G --> M[Python Joblib Model API]
    V --> E[Supabase Edge Functions]
    E --> DB[(PostgreSQL)]
    R --> DB
    RT --> DB
```

## Runtime components

### Browser application

The reviewed UI is stored as a compressed, chunked HTML release in `frontend_release_assets`. The Vercel root function fetches the release from the `factoryiq-live` Edge Function, adds the local ML gateway URL and password-length protection, then returns HTML with security headers.

### Supabase

Supabase provides:

- Email/password authentication and JWTs.
- PostgreSQL operational data.
- Row Level Security for admin and employee roles.
- Realtime database change subscriptions.
- Edge Functions for UI release serving and breached-password checking.

### ML path

1. The browser sends a Supabase access token to `/api/ml`.
2. The gateway validates the token and checks that the profile is active.
3. Factory Assistant questions are answered from the supplied authorized data snapshot.
4. Prediction requests are forwarded to the Joblib service.
5. Prediction inputs, outputs, model version, operator, and timestamp are saved in `prediction_history`.

## Main data flows

### Predictive maintenance

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Gateway
    participant ML
    participant DB
    User->>UI: Select machine and run prediction
    UI->>Gateway: POST maintenance + JWT
    Gateway->>Gateway: Validate JWT and active profile
    Gateway->>ML: Forward authorized request
    ML-->>Gateway: Risk, RUL, recommendation, importance
    Gateway-->>UI: Prediction response
    UI->>DB: Save prediction_history
    UI->>DB: Create alert when threshold exceeded
    User->>DB: Create work order from prediction
```

### Purchase-order receipt

Employee users can request a PO. Only an admin can move it through approval/ordering/receipt and update inventory stock. The database RLS policy blocks direct employee inventory updates.

## Deployment topology

- **Vercel project:** UI proxy, health endpoint, authenticated ML gateway.
- **Supabase project:** Auth, PostgreSQL, Realtime, Edge Functions.
- **ML service:** Python runtime with trained Joblib artifacts.

For a production factory, deploy the ML service and Vercel functions close to the Supabase database region and add a staging environment connected to a non-production Supabase branch.
