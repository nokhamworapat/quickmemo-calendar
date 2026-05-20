# QuickMemo Calendar

Fast note-taking and reminder capture for Thai and English text. Type a memo, save it locally, and when a date/time is detected you can create a Google Calendar event.

## Features

- Quick homepage input with live date/time preview
- Thai parser for `วันนี้`, `พรุ่งนี้`, `มะรืน`, weekday phrases, `14:00`, `บ่าย 2`, `ก่อนนอน`, and more
- English natural language parsing with `chrono-node`
- Postgres storage with Prisma
- Notes, Today, Upcoming, and Settings pages
- Optional Google OAuth sign-in and server-side Google Calendar event creation
- Auto-sync setting, default event duration, and timezone setting
- Works without Google Calendar connected
- Mobile-first PWA with manifest, service worker, app icons, and install support

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-style components
- Prisma
- SQLite
- NextAuth
- Google Calendar API
- chrono-node

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

   This repo also includes a `pnpm-lock.yaml`, so `pnpm install` is fine too.

2. Copy environment variables:

   ```bash
   cp .env.example .env
   ```

3. Fill in `.env`:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret"
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   DEFAULT_TIMEZONE="Asia/Bangkok"
   ```

4. Create the database and seed demo memos:

   ```bash
   npm run setup
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

If your Terminal does not have `npm`, run the included launcher instead:

```bash
zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/open-quickmemo.command
```

The launcher starts the app and opens `http://localhost:3000` in your default browser automatically.

To open it from a phone on the same Wi-Fi while developing, use the local network URL printed by the launcher, such as:

```text
http://192.168.x.x:3000
```

## PWA

The app includes:

- `public/manifest.webmanifest`
- `public/sw.js`
- 192x192 and 512x512 install icons
- Apple touch icon
- Splash image support for iOS home-screen launch
- Offline fallback page
- Browser install prompt support where available

It still works as a normal website. Phone PWA installation requires an HTTPS URL, such as a Vercel deployment. Local `http://192.168.x.x:3000` is useful for testing in a phone browser, but mobile browsers may not allow PWA installation from that non-HTTPS address.

## Deploy to Vercel

For phone PWA use, deploy to an HTTPS URL. The recommended setup is Vercel plus a managed Postgres database.

Full step-by-step guide:

```text
DEPLOY_PWA_HTTPS.md
```

Short version:

1. Push the project to GitHub.
2. Create a managed Postgres database with Prisma Postgres, Neon, or Supabase.
3. Create a new Vercel project from the GitHub repository.
4. Add environment variables in **Project Settings → Environment Variables**:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
   NEXTAUTH_URL="https://your-vercel-domain.vercel.app"
   NEXTAUTH_SECRET="generate-a-long-random-secret"
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   DEFAULT_TIMEZONE="Asia/Bangkok"
   ```

5. Set the build command if Vercel does not pick it up from `vercel.json`:

   ```bash
   npm run vercel-build
   ```

6. Deploy.
7. Add the deployed Google OAuth callback URL in Google Cloud:

   ```text
   https://your-vercel-domain.vercel.app/api/auth/callback/google
   ```

## Install on iPhone

1. Open the deployed HTTPS URL in Safari.
2. Tap the Share button.
3. Tap **Add to Home Screen**.
4. Confirm the name `QuickMemo`.
5. Open it from the iPhone home screen.

## Install on Android

1. Open the deployed HTTPS URL in Chrome.
2. Tap the menu button.
3. Tap **Add to Home screen** or **Install app**.
4. Confirm install.
5. Open it from the Android home screen.

## Build Android APK

This repo also includes a simple Android WebView wrapper in `android/`.

Build locally after installing Java 17, Gradle, and Android SDK:

```bash
zsh build-apk.command https://YOUR-QUICKMEMO-URL
```

The APK is created at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

You can also build it from GitHub Actions with the **Build Android APK** workflow.

## Google Cloud Setup

1. Open Google Cloud Console.
2. Create or select a project.
3. Go to **APIs & Services → Library**.
4. Enable **Google Calendar API**.
5. Go to **APIs & Services → OAuth consent screen**.
6. Configure the consent screen and add your test users if the app is in testing mode.
7. Go to **APIs & Services → Credentials**.
8. Create **OAuth client ID** credentials.
9. Choose **Web application**.
10. Add this authorized redirect URI:

    ```text
    http://localhost:3000/api/auth/callback/google
    ```

11. Copy the client ID and client secret into `.env`.

The app requests `https://www.googleapis.com/auth/calendar.events`, which allows it to create events without broad calendar access.

## API Routes

- `POST /api/memos` parses and saves a memo
- `GET /api/memos` lists memos
- `PATCH /api/memos/[id]` edits, completes, or archives a memo
- `DELETE /api/memos/[id]` deletes a memo
- `POST /api/calendar/sync` syncs one memo to Google Calendar
- `GET /api/settings` returns settings and calendar connection status
- `PATCH /api/settings` updates settings

## Example Inputs

- `Tomorrow 10am call client`
- `พรุ่งนี้ 10 โมง โทรตามงานคุณเอ`
- `ศุกร์นี้ 14:00 ประชุมทีม Creative`
- `วันนี้ 18:00 ซื้อของเข้าห้อง`
- `ไอเดียคอนเทนต์ รีวิวมุมโต๊ะทำงาน`
- `จดงาน: ทำ Key Visual Pride Month`
- `เตือนฉันพรุ่งนี้บ่าย 2 ส่งไฟล์ให้ทีม`

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run test:parser
```

## Local Demo Mode

If Google OAuth is not configured, the app still works as a local memo app. It stores memos under `local@quickmemo.test`. Calendar sync buttons will ask you to connect Google Calendar first.

## Known Limitations

- The Thai parser is intentionally simple and rule-based for MVP speed.
- Calendar sync creates events only in the user's primary Google Calendar.
- There is no recurring event support yet.
- Local demo mode stores memos under one local user until Google sign-in is configured.
