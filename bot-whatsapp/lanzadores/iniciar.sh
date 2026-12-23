#!/usr/bin/env bash
# Android (Termux), Linux y Mac: instala lo que falte y mantiene el bot encendido.
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null || ! command -v ffmpeg >/dev/null; then
  if command -v pkg >/dev/null; then
    pkg update -y && pkg install -y nodejs-lts ffmpeg || exit 1
  else
    echo "Instala Node.js 20 o superior y ffmpeg, y vuelve a ejecutar esto."
    exit 1
  fi
fi

# En Android evita que el sistema duerma el bot con la pantalla apagada.
command -v termux-wake-lock >/dev/null && termux-wake-lock

while true; do
  node bot.mjs
  codigo=$?
  # 0 = apagado a mano, 2 = hay que arreglar algo antes de seguir
  if [ $codigo -eq 0 ] || [ $codigo -eq 2 ]; then break; fi
  echo "El bot se ha parado. Lo vuelvo a abrir en 5 segundos..."
  sleep 5
done

command -v termux-wake-unlock >/dev/null && termux-wake-unlock
exit $codigo
