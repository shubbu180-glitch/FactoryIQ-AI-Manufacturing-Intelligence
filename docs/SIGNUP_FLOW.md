# FactoryIQ Signup Flow

1. A new user selects **Create employee account** on the login page.
2. The browser validates full name, email, password strength, password confirmation and the 72-byte password boundary.
3. Supabase Auth creates the account and sends a confirmation email.
4. A database trigger assigns `app_metadata.role = employee` before insertion.
5. The profile trigger creates an active `public.profiles` row with the supplied full name.
6. The confirmation link returns to FactoryIQ; the app accepts the implicit-flow session or asks the user to sign in.
7. RLS and the ML gateway authorize the user using the server-managed Employee role and active profile.
8. Only an administrator can later activate/deactivate the profile or assign administrative access.

## Production recommendations

- Configure the deployed URL as Supabase Site URL and Redirect URL.
- Configure custom SMTP for reliable branded delivery.
- Enable CAPTCHA before broad public registration.
- Enable Supabase leaked-password protection when the selected plan supports it.
