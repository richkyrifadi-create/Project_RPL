#!/usr/bin/env bash
# Deploy PraditaCare sekali jalan di VM Ubuntu baru (mis. Azure B1s): swap, Docker, konfigurasi,
# stack MariaDB + app + Nginx, HTTPS Let's Encrypt, lalu smoke test.
#
# Pemakaian (dari folder praditacare/, setelah git clone):
#   sudo bash deploy/scripts/siapkan-server.sh <domain-atau-IP> [email]
# Contoh:
#   sudo bash deploy/scripts/siapkan-server.sh praditacare.southeastasia.cloudapp.azure.com
#
# Aman dijalankan ulang: deploy/.env yang sudah ada tidak ditimpa (secret dan password DB tetap),
# dan Docker hanya membangun ulang bagian yang berubah. Panduan lengkap: docs/deployment/DEPLOY-AZURE.md
set -euo pipefail
HOST=${1:?Pemakaian: sudo bash deploy/scripts/siapkan-server.sh <domain-atau-IP> [email]}
EMAIL=${2:-}
DEPLOY_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$DEPLOY_DIR/.env"
COMPOSE=(docker compose -f "$DEPLOY_DIR/docker-compose.prod.yml" --env-file "$ENV_FILE")
langkah() { echo; echo "=== [$1] $2"; }

if [ "$(id -u)" -ne 0 ]; then echo "Jalankan dengan sudo: sudo bash $0 $*" >&2; exit 1; fi

langkah 1/6 "Swap 2 GB (RAM 1 GB tidak cukup untuk build)"
if [ "$(swapon --noheadings | wc -l)" -eq 0 ]; then
  if fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile; then
    grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo "Swap dibuat."
  else
    echo "PERINGATAN: swap gagal dibuat; build bisa kehabisan memori di VM 1 GB." && rm -f /swapfile
  fi
else
  echo "Swap sudah ada, dilewati."
fi

langkah 2/6 "Docker dan alat dasar"
if ! command -v docker >/dev/null 2>&1; then
  apt-get update -qq && apt-get install -y -qq git curl openssl ca-certificates >/dev/null
  curl -fsSL https://get.docker.com | sh
fi
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then usermod -aG docker "$SUDO_USER"; fi
docker compose version

langkah 3/6 "Konfigurasi deploy/.env"
if [ -f "$ENV_FILE" ]; then
  echo "deploy/.env sudah ada, tidak ditimpa. PUBLIC_HOST diperbarui ke $HOST."
  sed -i "s|^PUBLIC_HOST=.*|PUBLIC_HOST=$HOST|" "$ENV_FILE"
else
  sed -e "s|^PUBLIC_HOST=.*|PUBLIC_HOST=$HOST|" \
      -e "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 48)|" \
      -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 16)|" \
      -e "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=$(openssl rand -hex 16)|" \
      -e "s|^SEED_DEMO_DATA=.*|SEED_DEMO_DATA=true|" \
      "$DEPLOY_DIR/.env.production.example" > "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  echo "deploy/.env dibuat dengan secret dan password acak (tidak ditampilkan)."
fi

langkah 4/6 "Sertifikat awal + build dan nyalakan stack (build pertama 5-15 menit di B1s)"
if [ ! -f "$DEPLOY_DIR/nginx/certs/fullchain.pem" ]; then
  bash "$DEPLOY_DIR/scripts/buat-sertifikat.sh" "$HOST"
fi
mkdir -p "$DEPLOY_DIR/nginx/acme"
"${COMPOSE[@]}" up -d --build
echo -n "Menunggu aplikasi sehat"
for _ in $(seq 1 60); do
  if [ "$(docker inspect -f '{{.State.Health.Status}}' "$("${COMPOSE[@]}" ps -q app)" 2>/dev/null)" = healthy ]; then
    echo " OK"; break
  fi
  echo -n "."; sleep 5
done
"${COMPOSE[@]}" ps

langkah 5/6 "HTTPS Let's Encrypt"
if [[ $HOST =~ ^[0-9.]+$ ]]; then
  echo "Alamat berupa IP: tetap memakai sertifikat self-signed (browser menampilkan peringatan)."
elif bash "$DEPLOY_DIR/scripts/sertifikat-letsencrypt.sh" "$HOST" "$EMAIL"; then
  echo "HTTPS Let's Encrypt aktif."
else
  echo "PERINGATAN: Let's Encrypt gagal (cek port 80 terbuka dan nama DNS benar). Sementara memakai self-signed."
fi

langkah 6/6 "Smoke test"
bash "$DEPLOY_DIR/scripts/cek-online.sh" "https://$HOST/praditacare" || true

echo
echo "Selesai. Buka: https://$HOST/praditacare/"
echo "Akun demo (password Pradita123!): budi@student.pradita.ac.id, staf.it@pradita.ac.id, admin@pradita.ac.id"
