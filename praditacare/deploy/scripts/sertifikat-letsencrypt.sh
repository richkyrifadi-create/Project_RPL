#!/usr/bin/env bash
# Sertifikat HTTPS gratis dari Let's Encrypt (tanpa peringatan browser) untuk stack Docker.
# Syarat: stack sudah menyala (Nginx melayani port 80) dan <domain> mengarah ke IP server ini,
# mis. nama DNS gratis Azure: praditacare.southeastasia.cloudapp.azure.com.
#
# Pemakaian (dari folder praditacare/):
#   sudo bash deploy/scripts/sertifikat-letsencrypt.sh <domain> [email]   # terbitkan pertama kali
#   sudo bash deploy/scripts/sertifikat-letsencrypt.sh --perbarui         # perpanjang (dipanggil cron)
#
# Cara kerja: certbot (container resmi) memakai metode webroot. File tantangan ditulis ke deploy/nginx/acme,
# yang disajikan Nginx di http://<domain>/.well-known/acme-challenge/. Sertifikat lalu disalin ke
# deploy/nginx/certs (tempat Nginx membaca sertifikat) dan Nginx di-reload tanpa downtime.
set -euo pipefail
DEPLOY_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ACME_DIR="$DEPLOY_DIR/nginx/acme"
CERT_DIR="$DEPLOY_DIR/nginx/certs"
LE_DIR=/etc/letsencrypt
COMPOSE=(docker compose -f "$DEPLOY_DIR/docker-compose.prod.yml" --env-file "$DEPLOY_DIR/.env")
mkdir -p "$ACME_DIR" "$CERT_DIR"

certbot() {
  docker run --rm -v "$LE_DIR:/etc/letsencrypt" -v "$ACME_DIR:/var/www/certbot" certbot/certbot "$@"
}

pasang() {
  local domain=$1
  cp -L "$LE_DIR/live/$domain/fullchain.pem" "$CERT_DIR/fullchain.pem"
  cp -L "$LE_DIR/live/$domain/privkey.pem" "$CERT_DIR/privkey.pem"
  # Nginx di container membaca file sebagai user nginx; folder certs tidak di-commit dan hanya ada di server.
  chmod 644 "$CERT_DIR/fullchain.pem" "$CERT_DIR/privkey.pem"
  "${COMPOSE[@]}" exec -T nginx nginx -s reload
  echo "Sertifikat Let's Encrypt untuk $domain terpasang:"
  openssl x509 -in "$CERT_DIR/fullchain.pem" -noout -subject -issuer -enddate
}

if [ "${1:-}" = "--perbarui" ]; then
  certbot renew --webroot -w /var/www/certbot --quiet
  domain=$(grep -E '^PUBLIC_HOST=' "$DEPLOY_DIR/.env" | cut -d= -f2)
  pasang "$domain"
  exit 0
fi

DOMAIN=${1:?Pemakaian: sertifikat-letsencrypt.sh <domain> [email]  atau  --perbarui}
EMAIL=${2:-}
if [[ $DOMAIN =~ ^[0-9.]+$ ]]; then
  echo "Let's Encrypt butuh nama domain, bukan IP. Pakai nama DNS Azure (xxx.<region>.cloudapp.azure.com)." >&2
  exit 1
fi
if [ -n "$EMAIL" ]; then AKUN=(-m "$EMAIL"); else AKUN=(--register-unsafely-without-email); fi

certbot certonly --webroot -w /var/www/certbot -d "$DOMAIN" --agree-tos --non-interactive "${AKUN[@]}"
pasang "$DOMAIN"

# Perpanjangan otomatis (sertifikat berlaku 90 hari): dicoba tiap Senin 03:00; certbot hanya memperpanjang bila < 30 hari.
echo "0 3 * * 1 root bash $DEPLOY_DIR/scripts/sertifikat-letsencrypt.sh --perbarui >> /var/log/praditacare-sertifikat.log 2>&1" \
  > /etc/cron.d/praditacare-sertifikat
echo "Perpanjangan otomatis dipasang di /etc/cron.d/praditacare-sertifikat."
