# GitHub par FactoryIQ upload karne ke steps

## Method 1: GitHub website se

1. GitHub par **New repository** kholo.
2. Repository name rakho: `FactoryIQ-AI-Manufacturing-Intelligence`.
3. Public ya Private choose karo.
4. README initialize mat karo, kyunki package me README already hai.
5. Repository create karo.
6. ZIP extract karke saare files repository me upload karo.
7. Commit message likho: `Initial FactoryIQ production-ready release`.
8. Vercel me **Add New → Project** karke isi GitHub repository ko import karo.
9. `.env.example` ke variables Vercel Environment Variables me add karo.
10. Deploy ke baad `/health` open karke `ok: true` verify karo.

## Method 2: Terminal se

```bash
git init
git add .
git commit -m "Initial FactoryIQ production-ready release"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

## Important

- `.env.local` GitHub par upload mat karna.
- Supabase service-role key kabhi commit mat karna.
- Joblib model binaries tabhi upload karo jab unko public karne ki permission ho.
- Production se pehle Vercel aur Supabase environment variables dobara verify karo.
