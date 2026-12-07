#!/usr/bin/env bash
# Builds an installable (debug-signed) APK without Gradle or Android Studio,
# using only the plain SDK command-line tools:
#   Ubuntu/Debian:  sudo apt install android-sdk-platform-23 aapt dalvik-exchange zipalign apksigner
# For Play Store releases use the Gradle project instead (open android/ in Android Studio).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WEB="$(dirname "$HERE")"
SDK_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
PKG=com.funwithgk.app
VERSION_NAME=$(sed -n 's/.*versionName "\(.*\)".*/\1/p' "$HERE/app/build.gradle")
VERSION_CODE=$(sed -n 's/.*versionCode \([0-9]*\).*/\1/p' "$HERE/app/build.gradle")
OUT="$HERE/build/manual"
APK="$HERE/build/FunWithGK-v$VERSION_NAME.apk"
KEYSTORE="${KEYSTORE:-$HERE/debug.keystore}"

rm -rf "$OUT" && mkdir -p "$OUT"/{gen,classes,assets/www}

echo "• Copying the web game into the app"
cp -r "$WEB"/index.html "$WEB"/css "$WEB"/js "$WEB"/assets "$OUT/assets/www/"

echo "• Packaging resources"
# The API 23 SDK predates android:roundIcon; launchers fall back to the adaptive icon (Android 8+) or ic_launcher.
sed -e "s|<manifest |<manifest package=\"$PKG\" |" -e '/android:roundIcon=/d' \
  "$HERE/app/src/main/AndroidManifest.xml" > "$OUT/AndroidManifest.xml"
aapt package -f -m \
  -M "$OUT/AndroidManifest.xml" -S "$HERE/app/src/main/res" -A "$OUT/assets" \
  -I "$SDK_JAR" -J "$OUT/gen" \
  --min-sdk-version 21 --target-sdk-version 35 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -0 woff2 \
  -F "$OUT/unsigned.apk"

echo "• Compiling Java"
javac -nowarn --release 8 -classpath "$SDK_JAR" -d "$OUT/classes" \
  $(find "$HERE/app/src/main/java" "$OUT/gen" -name '*.java') 2> "$OUT/javac.log" \
  || { grep -v '^Picked up' "$OUT/javac.log"; exit 1; }
dalvik-exchange --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)

echo "• Aligning and signing"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Fun with GK Debug" 2>&1 | grep -v '^Picked up' || true
fi
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out "$APK" "$OUT/aligned.apk"
apksigner verify "$APK"

echo "✓ Built $APK"
