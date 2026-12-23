#!/bin/bash
# Prueba las reglas, compila Purgatorio y deja el APK en dist/Purgatorio-<versión>.zip y la versión para iPhone en ../docs
set -euo pipefail
cd "$(dirname "$0")"
export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
[ -d web/node_modules ] || (cd web && npm ci)
(cd web && npm test --silent >/dev/null && node build.mjs && WEB=1 node build.mjs)
[ -f android/firma.properties ] || echo "Aviso: falta firma.properties. El APK llevará la firma de depuración y no podrá actualizar una instalación hecha con otra llave."
(cd android && gradle -q :app:assembleRelease)
V=$(sed -n 's/.*versionName = "\(.*\)"/\1/p' android/app/build.gradle.kts)
mkdir -p dist && cp android/app/build/outputs/apk/release/app-release.apk "dist/Purgatorio-$V.apk"
(cd dist && rm -f "Purgatorio-$V.zip" && zip -q "Purgatorio-$V.zip" "Purgatorio-$V.apk")
echo "Listo: purgatorio/dist/Purgatorio-$V.zip"
