# Build APK

This project includes a minimal Android WebView wrapper in `android/`.

The APK wraps a deployed QuickMemo Calendar URL. The Next.js API routes, Prisma, and Google Calendar server-side code must run on a server such as Vercel. The APK should point to that HTTPS URL.

## Requirements

- Java 17
- Gradle
- Android SDK
- Deployed QuickMemo HTTPS URL

## Build Locally

```bash
zsh /Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack/build-apk.command https://YOUR-QUICKMEMO-URL
```

Output:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## Build With GitHub Actions

1. Push this project to GitHub.
2. Open **Actions**.
3. Run **Build Android APK**.
4. Enter your deployed QuickMemo HTTPS URL.
5. Download the `quickmemo-calendar-debug-apk` artifact.
6. Install `app-debug.apk` on Android.

## Install on Android

1. Transfer `app-debug.apk` to the phone.
2. Open it from Files.
3. Allow install from unknown sources if prompted.
4. Install and open **QuickMemo**.

For Play Store distribution, create a release build and sign it with your own keystore.
