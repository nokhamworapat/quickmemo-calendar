# Install QuickMemo Calendar on Android

The app must be available from an HTTPS URL before Android can install it as a PWA.

## Fastest Path: Vercel

1. Run the deploy helper from Terminal:

   ```bash
   zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/deploy-vercel.command
   ```

2. Log in to Vercel when prompted.
3. Accept the default project setup.
4. Copy the final production URL, for example:

   ```text
   https://quickmemo-calendar.vercel.app
   ```

5. On Android, open that URL in Chrome.
6. Tap the menu button.
7. Tap **Install app** or **Add to Home screen**.
8. Open **QuickMemo** from the home screen.

## Google Calendar OAuth After Deploy

Update Google Cloud OAuth redirect URI to:

```text
https://YOUR-VERCEL-DOMAIN/api/auth/callback/google
```

Set these Vercel environment variables:

```env
NEXTAUTH_URL="https://YOUR-VERCEL-DOMAIN"
NEXTAUTH_SECRET="generate-a-long-random-secret"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
DEFAULT_TIMEZONE="Asia/Bangkok"
```

For production, use a hosted database instead of SQLite because Vercel file storage is not persistent.
