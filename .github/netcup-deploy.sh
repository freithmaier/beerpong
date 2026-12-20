#!/usr/bin/env bash
# Läuft AUF DEM SERVER (wird von der GitHub Action per `ssh … bash -s` gestartet).
# Entpackt ein Release neben die laufende App und schaltet dann in einem Rutsch um.
#
#   bash -s -- <APP_DIR> <ARCHIV> "<KEEP>" [restart]
#
#   APP_DIR  z. B. apps/meine-app   (relativ zur Webspace-Wurzel)
#   ARCHIV   hochgeladenes tar.gz, z. B. .deploy/xyz.tar.gz
#   KEEP     Leerzeichen-getrennte Pfade, die vom alten Stand übernommen werden
#            (z. B. ".env .well-known storage public/uploads")
#   restart  -> Node/Python-App (Passenger) neu starten
set -euo pipefail
APP_DIR="${1:?APP_DIR fehlt}"; ARCHIVE="${2:?Archiv fehlt}"; KEEP="${3:-}"; RESTART="${4:-}"

case "$APP_DIR" in
  apps/?*) ;;
  *) echo "Abbruch: APP_DIR muss unter apps/ liegen (ist: '$APP_DIR')"; exit 1 ;;
esac
case "$APP_DIR" in *..*) echo "Abbruch: '..' im Pfad"; exit 1 ;; esac
APP_DIR="${APP_DIR%/}"

NEW="$APP_DIR.__new"; OLD="$APP_DIR.__old"
rm -rf "$NEW" "$OLD"
mkdir -p "$NEW"
tar -xzf "$ARCHIVE" -C "$NEW" --no-same-owner

if [ -d "$APP_DIR" ]; then
  for k in $KEEP; do
    case "$k" in /*|*..*) echo "KEEP-Pfad ignoriert: $k"; continue ;; esac
    if [ -e "$APP_DIR/$k" ]; then
      rm -rf "${NEW:?}/$k"
      mkdir -p "$(dirname "$NEW/$k")"
      mv "$APP_DIR/$k" "$NEW/$k"
      echo "übernommen: $k"
    fi
  done
  mv "$APP_DIR" "$OLD"
fi
mv "$NEW" "$APP_DIR"
chmod 755 "$APP_DIR"
[ -f "$APP_DIR/.env" ] && chmod 600 "$APP_DIR/.env"
rm -rf "$OLD" "$ARCHIVE"

if [ "$RESTART" = "restart" ]; then
  mkdir -p "$APP_DIR/tmp" && touch "$APP_DIR/tmp/restart.txt"
  echo "Neustart angestoßen"
fi
echo "✔ deployed: $APP_DIR ($(date '+%F %T'))"
