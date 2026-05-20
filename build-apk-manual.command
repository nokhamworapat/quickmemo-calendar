#!/bin/zsh

set -e

cd "$(dirname "$0")"

APP_URL="${1:-http://172.17.45.110:3000}"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
BUILD_TOOLS="$SDK/build-tools/37.0.0"
ANDROID_JAR="$SDK/platforms/android-36.1/android.jar"
JAVA_HOME_STUDIO="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

if [ ! -f "$BUILD_TOOLS/aapt2" ]; then
  BUILD_TOOLS="$SDK/build-tools/36.1.0"
fi

if [ ! -f "$ANDROID_JAR" ]; then
  echo "Android platform android-36.1 is missing."
  exit 1
fi

if [ -x "$JAVA_HOME_STUDIO/bin/javac" ]; then
  JAVAC="$JAVA_HOME_STUDIO/bin/javac"
  KEYTOOL="$JAVA_HOME_STUDIO/bin/keytool"
  export JAVA_HOME="$JAVA_HOME_STUDIO"
  export PATH="$JAVA_HOME_STUDIO/bin:$PATH"
else
  JAVAC="$(command -v javac)"
  KEYTOOL="$(command -v keytool)"
fi

if [ -z "$JAVAC" ] || [ -z "$KEYTOOL" ]; then
  echo "Java JDK tools are missing."
  exit 1
fi

OUT="$PWD/android/manual-build"
APP="$PWD/android/app"
rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/keystore"

echo "Building QuickMemo APK for:"
echo "  $APP_URL"

"$BUILD_TOOLS/aapt2" compile --dir "$APP/src/main/res" -o "$OUT/compiled/resources.zip"

"$BUILD_TOOLS/aapt2" link \
  -I "$ANDROID_JAR" \
  --manifest "$APP/src/main/AndroidManifest.xml" \
  --java "$OUT/gen" \
  --min-sdk-version 23 \
  --target-sdk-version 35 \
  -o "$OUT/unsigned.apk" \
  "$OUT/compiled/resources.zip"

mkdir -p "$OUT/gen/com/quickmemo/calendar"
cat > "$OUT/gen/com/quickmemo/calendar/BuildConfig.java" <<EOF
package com.quickmemo.calendar;

public final class BuildConfig {
    public static final boolean DEBUG = true;
    public static final String APPLICATION_ID = "com.quickmemo.calendar";
    public static final String BUILD_TYPE = "debug";
    public static final int VERSION_CODE = 1;
    public static final String VERSION_NAME = "1.0.0";
    public static final String QUICKMEMO_URL = "$APP_URL";
}
EOF

"$JAVAC" --release 17 \
  -classpath "$ANDROID_JAR" \
  -d "$OUT/classes" \
  $(find "$OUT/gen" "$APP/src/main/java" -name "*.java")

"$BUILD_TOOLS/d8" \
  --min-api 23 \
  --lib "$ANDROID_JAR" \
  --output "$OUT/dex" \
  $(find "$OUT/classes" -name "*.class")

cp "$OUT/unsigned.apk" "$OUT/with-dex.apk"
(cd "$OUT/dex" && zip -q -u "$OUT/with-dex.apk" classes.dex)

"$BUILD_TOOLS/zipalign" -f -p 4 "$OUT/with-dex.apk" "$OUT/aligned.apk"

KEYSTORE="$OUT/keystore/quickmemo-debug.jks"
"$KEYTOOL" -genkeypair \
  -keystore "$KEYSTORE" \
  -storepass android \
  -keypass android \
  -alias quickmemo \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -dname "CN=QuickMemo Debug,O=QuickMemo,C=TH" >/dev/null

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$OUT/QuickMemo-debug.apk" \
  "$OUT/aligned.apk"

"$BUILD_TOOLS/apksigner" verify "$OUT/QuickMemo-debug.apk"

echo ""
echo "APK created:"
echo "$OUT/QuickMemo-debug.apk"
