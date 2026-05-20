#!/bin/zsh

set -e

cd "$(dirname "$0")"

if [ -z "$1" ]; then
  echo "Usage:"
  echo "  zsh build-apk.command https://your-quickmemo-url"
  echo ""
  echo "Example:"
  echo "  zsh build-apk.command https://quickmemo-calendar.vercel.app"
  exit 1
fi

QUICKMEMO_URL="$1"

if ! command -v java >/dev/null 2>&1; then
  echo "Java is required to build APK."
  echo "Install Android Studio or Temurin JDK 17 first."
  exit 1
fi

if ! command -v gradle >/dev/null 2>&1; then
  echo "Gradle is required to build APK."
  echo "Install Android Studio or Gradle first."
  exit 1
fi

if [ -z "$ANDROID_HOME" ] && [ ! -d "$HOME/Library/Android/sdk" ]; then
  echo "Android SDK is required to build APK."
  echo "Install Android Studio and the Android SDK first."
  exit 1
fi

if [ -z "$ANDROID_HOME" ]; then
  export ANDROID_HOME="$HOME/Library/Android/sdk"
fi

cd android
gradle assembleDebug -PquickmemoUrl="$QUICKMEMO_URL"

echo ""
echo "APK created:"
echo "$(pwd)/app/build/outputs/apk/debug/app-debug.apk"
