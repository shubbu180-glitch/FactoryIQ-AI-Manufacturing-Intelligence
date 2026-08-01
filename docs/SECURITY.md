# Security Model

## Authentication

- Supabase issues the access and refresh tokens.
- The application never stores a user's plaintext password.
- Password recovery is handled by Supabase Auth.
- Password input is limited to 72 UTF-8 bytes to match bcrypt constraints.

## Authorization

Authorization is enforced in PostgreSQL Row Level Security.

### Admin

- Manage machines, products, suppliers, inventory, profiles, and sensitive records.
- Read audit logs.
- Approve/order/receive purchase orders.

### Employee

- Read operational data while the profile is active.
- Add telemetry, predictions, reports, alerts, work orders, and PO requests where permitted.
- Cannot directly modify machines, inventory, users, or audit history.

## Active-profile kill switch

Most policies call `private.factoryiq_is_active()`. Deactivating a profile removes operational access even if an old JWT has not yet expired.

## ML gateway

- Requires a valid bearer token.
- Checks the Auth role and active profile.
- Rate limits requests.
- Does not expose a service-role key.
- Sends the user's token to the upstream model service.

## Secrets

Never commit:

- Supabase service-role key
- database password or connection string
- trained proprietary model binaries
- user passwords or session tokens

A Supabase publishable key is designed for client use, but it is safe only when every exposed table has correct RLS policies.

## Password breach check

`factoryiq-password-check` uses the Have I Been Pwned range API. The browser hashes the password and sends only the first five SHA-1 characters; the complete password and full hash are not sent.

## Remaining production actions

- Enable Supabase's platform-level leaked-password protection.
- Configure custom SMTP and approved redirect URLs.
- Add WAF/rate-limit rules for public production traffic.
- Rotate keys after accidental exposure.
- Send logs to a retained observability system.
- Conduct an independent penetration test before real factory deployment.


## Signup controls

Public signups are assigned `employee` in `auth.users.raw_app_meta_data` by a database trigger before the Auth row is inserted. The profile trigger then creates the public profile. Admin role assignment remains an administrative action and is not exposed in the registration form. Email confirmation should remain enabled, and custom SMTP plus CAPTCHA are recommended before a public launch.
