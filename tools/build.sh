#!/bin/bash
# Compila EnriqueApp y deja el APK dentro de dist/EnriqueApp-<versión>.zip
# Requisitos: Java 17 o superior y Gradle 8.14. El SDK de Android se descarga si falta.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
if [ ! -d "$ANDROID_HOME/platforms/android-36" ] || [ ! -d "$ANDROID_HOME/build-tools/36.0.0" ]; then
  M="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
  if [ ! -x "$M" ]; then
    mkdir -p "$ANDROID_HOME/cmdline-tools"
    curl -fsSL -o /tmp/cmdtools.zip https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip
    unzip -q /tmp/cmdtools.zip -d "$ANDROID_HOME/cmdline-tools" && mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
  fi
  yes | "$M" --licenses >/dev/null || true
  "$M" "platforms;android-36" "build-tools;36.0.0"
fi
[ -f firma.properties ] || echo "Aviso: no hay firma.properties. El APK irá con la firma de depuración y no podrá actualizar una instalación hecha con otra llave."
gradle -q :app:assembleRelease
V=$(sed -n 's/.*versionName = "\(.*\)"/\1/p' app/build.gradle.kts)
mkdir -p dist && cp app/build/outputs/apk/release/app-release.apk "dist/EnriqueApp-$V.apk"
(cd dist && rm -f "EnriqueApp-$V.zip" && zip -q "EnriqueApp-$V.zip" "EnriqueApp-$V.apk")
echo "Listo: dist/EnriqueApp-$V.zip"
