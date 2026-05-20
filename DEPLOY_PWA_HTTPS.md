# Deploy QuickMemo as an HTTPS PWA

Use this when you want QuickMemo to open from the internet and install on a phone as a PWA, even when your computer is turned off.

## Recommended Setup

- App hosting: Vercel
- Database: Prisma Postgres, Neon, Supabase, or another managed Postgres database
- Login: Google OAuth

## 1. Push to GitHub

Run:

```bash
zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/push-github.command
```

If GitHub asks for a password, paste a Personal Access Token with `repo` and `workflow` permissions.

## 2. Create a Postgres database

Choose one:

- Prisma Postgres from the Vercel Marketplace
- Neon
- Supabase

Copy the database connection string. It should look similar to:

```text
postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require
```

## 3. Create the Vercel project

1. Open Vercel.
2. Add New Project.
3. Import `nokhamworapat/quickmemo-calendar`.
4. Keep the framework as Next.js.
5. Add the environment variables below before deploying.

You can also run this helper from Terminal:

```bash
zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/deploy-vercel.command
```

It prints a ready-to-use `NEXTAUTH_SECRET` and starts the Vercel deploy flow.

## 4. Add Vercel environment variables

Required:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
NEXTAUTH_URL="https://your-vercel-domain.vercel.app"
NEXTAUTH_SECRET="generate-a-long-random-secret"
DEFAULT_TIMEZONE="Asia/Bangkok"
```

Recommended for a private personal PWA:

```env
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

## 5. Google OAuth setup

In Google Cloud Console, add this redirect URI to the web OAuth client:

```text
https://your-vercel-domain.vercel.app/api/auth/callback/google
```

Replace `your-vercel-domain.vercel.app` with the real Vercel domain.

## 6. Deploy

Vercel will use `vercel.json`, which runs:

```bash
npm run vercel-build
```

That command generates Prisma Client, applies database migrations, and builds the Next.js app.

## 7. Install on phone

iPhone:

1. Open the HTTPS Vercel URL in Safari.
2. Tap Share.
3. Tap Add to Home Screen.
4. Open QuickMemo from the home screen.

Android:

1. Open the HTTPS Vercel URL in Chrome.
2. Tap the menu button.
3. Tap Install app or Add to Home screen.
4. Open QuickMemo from the home screen.
