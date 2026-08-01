# Verified Test Results — 1 August 2026

## Production endpoints

- Frontend deployment: HTTP 200
- Release doctype: valid HTML
- ML metadata endpoint: HTTP 200
- Production health check: passed
- Latest Vercel runtime errors after final deployment: none observed


## Public signup — v1.1

- Create Account form deployed on the production login page.
- Full name, email, password and password-confirmation validation: passed.
- Public Supabase signup endpoint: HTTP 200.
- Email confirmation required: confirmed.
- New Auth user `app_metadata.role`: `employee`.
- Automatically created profile role: `employee`.
- Automatically created profile active state: `true`.
- Full name metadata copied into the profile: passed.
- Public registration cannot select Admin role.
- Temporary signup user deleted after verification; final temporary-user count: 0.
- Latest production deployment runtime error/fatal logs: none observed.

## Authentication

- Existing admin and employee accounts are confirmed and active.
- Real temporary password login succeeded.
- Temporary users were deleted after tests.
- A test initially exposed bcrypt's 72-byte limit; the release now enforces a 72 UTF-8 byte maximum.

## RLS and roles

| Test | Result |
|---|---|
| Admin visible profiles | 2 |
| Employee visible profiles | 1 (own profile) |
| Admin visible audit logs | Allowed |
| Employee visible audit logs | 0 / blocked |
| Employee machine insert | Rejected by RLS |
| Employee prediction insert | Allowed |
| Inactive user operational rows | 0 |
| Employee direct inventory update | 0 rows affected |

## AI smoke tests

| Module | Result |
|---|---|
| Maintenance | Passed; sample risk 92.4% |
| Quality | Passed; sample risk 6% |
| Energy | Passed; sample forecast 204.48 kWh |
| Production | Passed; sample capacity 374 units |
| Model Lab | Passed |
| Assistant | Passed after context-specific fix |

The corrected Assistant identified `CNC-01` as requiring attention using health 62%, temperature 94 °C, and vibration 6.4, then recommended an immediate inspection and high-priority work order.

## Operational workflows

- Employee work-order create/update: passed.
- Employee purchase-order request: passed.
- Employee report history insert: passed.
- Admin purchase-order receipt: passed.
- Stock changed from 920 to 945 in a rolled-back transaction and `received_at` was populated.

## Cleanup

Final verification found:

- 0 temporary smoke users
- 0 E2E work orders
- 0 E2E purchase orders
- 0 E2E machines
- 0 E2E reports

All database write tests were performed inside rollbacks or explicitly cleaned up.
