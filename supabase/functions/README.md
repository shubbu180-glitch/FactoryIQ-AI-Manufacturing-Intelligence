# Supabase Edge Functions

Deploy with JWT verification enabled for `factoryiq-password-check`. The `factoryiq-live` release endpoint is public because it contains only the frontend bundle and public configuration; it retrieves release rows with the service role inside the function.

```bash
supabase functions deploy factoryiq-live --no-verify-jwt
supabase functions deploy factoryiq-password-check
```
