#!/usr/bin/env bash
# ==============================================================================
# deploy/deploy.sh — راه‌اندازی کامل Shahrbano روی سرور لینوکسی (یک‌کلیک)
#
# استفاده:
#   bash deploy/deploy.sh
#
# چه کار می‌کند (idempotent — قابل اجرا در هر بار):
#   1. اگر .env ریشه وجود ندارد، از .env.example می‌سازد
#      (تولید خودکار APP_KEY و DB_PASSWORD قوی)
#   2. docker compose up -d --build (پنج سرویس: mysql, backend, nginx, admin, site)
#      مایگریشن‌ها خودکار در entrypoint بک‌اند اجرا می‌شوند.
#   3. صبر برای healthy شدن بک‌اند (چک /up)
#   4. فقط در اولین اجرا: db:seed (در صورت SEED_ON_FIRST_RUN=true)
#      و ساخت کاربر مدیر (از ADMIN_EMAIL/ADMIN_PASSWORD یا تولید رمز)
#   5. smoke test: API /up + پنل ادمین + سایت عمومی
# ==============================================================================
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"

info()  { printf '\n\033[1;34m[deploy]\033[0m %s\n' "$*"; }
ok()    { printf '\033[1;32m[ok]\033[0m %s\n' "$*"; }
warn()  { printf '\033[1;33m[warn]\033[0m %s\n' "$*"; }
fail()  { printf '\033[1;31m[fail]\033[0m %s\n' "$*"; exit 1; }

command -v docker >/dev/null 2>&1 || fail "Docker نصب نیست. ابتدا: curl -fsSL https://get.docker.com | sh"
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 موجود نیست."

# ------------------------------------------------------------------ 1) .env
setup_env() {
  if [ ! -f .env ]; then
    info "فایل .env پیدا نشد؛ از .env.example ساخته می‌شود."
    cp .env.example .env
  fi

  # تولید APP_KEY اگر خالی باشد
  if ! grep -Eq '^APP_KEY=base64:[A-Za-z0-9+/=]{40,}$' .env; then
    info "تولید APP_KEY..."
    local key
    key="base64:$(openssl rand -base64 32 | tr -d '\n')"
    # اگر خط APP_KEY وجود دارد جایگزین کن، وگرنه اضافه کن
    if grep -Eq '^APP_KEY=' .env; then
      # جایگزینی امن بدون وابستگی به sed روی محتوای خاص
      awk -v k="$key" '/^APP_KEY=/ {print k; next} {print}' .env > .env.tmp && mv .env.tmp .env
    else
      echo "APP_KEY=$key" >> .env
    fi
    ok "APP_KEY ساخته شد."
  fi

  # تولید DB_PASSWORD اگر خالی یا مقادیر پیش‌فرض باشد
  if ! grep -Eq '^DB_PASSWORD=.+' .env; then
    info "تولید DB_PASSWORD قوی..."
    local pw
    pw="$(openssl rand -base64 24 | tr -d '\n')"
    awk -v p="$pw" '/^DB_PASSWORD=/ {print "DB_PASSWORD=" p; next} {print}' .env > .env.tmp && mv .env.tmp .env
    ok "DB_PASSWORD ساخته شد. (در صورت تغییر بعد از اولین اجرا، دیتابیس را هم باید مهاجرت کنید.)"
  fi

  chmod 600 .env
  ok "فایل .env آماده است (chmod 600)."
}

# ------------------------------------------------------------------ 2) build & up
build_and_up() {
  info "ساخت و اجرای استک (این اولین بار ممکن است ۵-۱۵ دقیقه طول بکشد)..."
  docker compose up -d --build
  ok "استک بالا آمد."
}

# ------------------------------------------------------------------ 3) health wait
wait_for_healthy() {
  info "صبر برای آماده‌شدن بک‌اند (migrations + health)..."
  local i
  for i in $(seq 1 60); do
    if curl -sf "http://127.0.0.1:${BACKEND_PORT:-8000}/up" >/dev/null 2>&1; then
      ok "بک‌اند healthy است."
      return 0
    fi
    sleep 5
  done
  warn "پاسخ /up دریافت نشد؛ لاگ بک‌اند برای عیب‌یابی:"
  docker compose logs --tail=50 backend
  fail "بک‌اند بعد از ۵ دقیقه آماده نشد."
}

# ------------------------------------------------------------------ 4) first-run seed + admin
first_run_init() {
  # شمارش کاربران: اگر صفر باشد یعنی اولین اجراست
  local users
  users="$(docker compose exec -T backend php artisan tinker --execute='echo \App\Models\User::count();' 2>/dev/null | tail -n1 | tr -dc '0-9' || echo 0)"
  users="${users:-0}"
  [ "$users" -gt 0 ] 2>/dev/null && { ok "کاربران موجود است؛ initialization اولیه رد شد."; return 0; }
  info "اولین اجراست؛ داده‌های اولیه و مدیر ساخته می‌شوند."

  # Seed (اختیاری)
  local seed="false"
  seed="$(grep -E '^SEED_ON_FIRST_RUN=' .env | cut -d= -f2 || true)"
  if [ "$seed" = "true" ]; then
    info "اجرای db:seed ..."
    docker compose exec -T backend php artisan db:seed --force
    ok "Seed انجام شد."
  fi

  # Admin
  local admin_email admin_pass
  admin_email="$(grep -E '^ADMIN_EMAIL=' .env | cut -d= -f2 || true)"
  admin_pass="$(grep -E '^ADMIN_PASSWORD=' .env | cut -d= -f2 || true)"
  if [ -n "$admin_email" ] && [ -n "$admin_pass" ]; then
    docker compose exec -T backend php artisan admin:create --email="$admin_email" --password="$admin_pass" --update
    ok "مدیر ساخته شد: $admin_email"
  else
    info "ADMIN_EMAIL/ADMIN_PASSWORD در .env خالی است؛ مدیر با رمز تولیدی ساخته می‌شود."
    admin_email="${admin_email:-admin@localhost}"
    if [ -z "$admin_pass" ]; then
      admin_pass="$(openssl rand -base64 12)"
      warn "رمز عبور مدیر تولیدی (فقط این‌بار نمایش داده می‌شود!): $admin_pass"
    fi
    docker compose exec -T backend php artisan admin:create --email="$admin_email" --password="$admin_pass" --update
    ok "مدیر ساخته شد: $admin_email"
  fi
}

# ------------------------------------------------------------------ 5) smoke test
smoke_test() {
  info "smoke test سرویس‌ها..."
  local backend_port="${BACKEND_PORT:-8000}" frontend_port="${FRONTEND_PORT:-3000}" site_port="${SITE_PORT:-3001}"
  local fail=0

  if curl -sf "http://127.0.0.1:${backend_port}/up" >/dev/null 2>&1; then
    ok "API:      http://127.0.0.1:${backend_port}/up  ✅"
  else
    fail=1; warn "API پاسخ نمی‌دهد: http://127.0.0.1:${backend_port}/up"
  fi
  if curl -sf -o /dev/null "http://127.0.0.1:${frontend_port}"; then
    ok "Admin:    http://127.0.0.1:${frontend_port}  ✅"
  else
    fail=1; warn "پنل ادمین پاسخ نمی‌دهد: http://127.0.0.1:${frontend_port}"
  fi
  if curl -sf -o /dev/null "http://127.0.0.1:${site_port}"; then
    ok "Site:     http://127.0.0.1:${site_port}  ✅"
  else
    fail=1; warn "سایت عمومی پاسخ نمی‌دهد: http://127.0.0.1:${site_port}"
  fi

  [ "$fail" -eq 0 ] || fail "برخی سرویس‌ها ready نیستند. بررسی کنید: docker compose logs"
}

# ------------------------------------------------------------------ run
SERVER_IP="$(grep -E '^SERVER_IP=' .env 2>/dev/null | cut -d= -f2 || true)"
HOST_DISPLAY="${SERVER_IP:-<server-ip>}"

setup_env
build_and_up
wait_for_healthy
first_run_init
smoke_test

info "🎉 استقرار با موفقیت انجام شد."
cat <<EOF

  آدرس‌های دسترسی (روی سرور):
    API:        http://${HOST_DISPLAY}:${BACKEND_PORT:-8000}
    پنل ادمین:  http://${HOST_DISPLAY}:${FRONTEND_PORT:-3000}
    سایت:       http://${HOST_DISPLAY}:${SITE_PORT:-3001}

  دستورات مفید:
    docker compose logs -f            # لاگ زنده
    docker compose exec backend php artisan <command>
    make down / make up               # خاموش / روشن

  ⚠️  اگر از خارج سرور می‌خواهید دسترسی داشته باشید:
    - فایروال/Security Group پورت‌های 8000, 3000, 3001 را باز کنید
    - مقادیر SITE_URL/ADMIN_URL/PUBLIC_API_URL در .env را آدرس واقعی
      (http://SERVER-IP یا https://domain) بگذارید و دوباره up کنید.
    - برای HTTPS پیشنهاد می‌شود یک reverse-proxy (Caddy/Traefik) جلوتر بگذارید
      (راهنما: docs/DEPLOY.md)
EOF
