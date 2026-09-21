#!/usr/bin/env bash
# ==============================================================================
# scripts/setup-runner.sh — نصب GitHub Actions Self-Hosted Runner روی سرور
#
# پیش‌نیاز: Docker + Docker Compose v2 نصب و داکر بدون sudo قابل اجرا باشد.
#
# استفاده (روی سرور، با کاربری که عضو گروه docker است):
#   bash scripts/setup-runner.sh <RUNNER_TOKEN> [repo_owner/repo_name]
#
# RUNNER_TOKEN را از اینجا بگیرید (موقت، ~۱۰ دقیقه معتبر):
#   GitHub → repo → Settings → Actions → Runners → New self-hosted runner
#   (OS: Linux) → مرحله 2 کپی کنید
#
# خروجی: سرویس systemd "actions-runner" با برچسب‌های:
#   self-hosted, linux, docker, x64, shahrbano
# ==============================================================================
set -euo pipefail

TOKEN="${1:-}"
REPO="${2:-$(cd "$(dirname "$0")/.." && git config --get remote.origin.url 2>/dev/null | sed -E 's#(https?://github.com/|git@github.com:)##; s#\.git$##')}"

[ -n "$TOKEN" ] || { echo "کاربرد: bash scripts/setup-runner.sh <RUNNER_TOKEN> [owner/repo]"; exit 1; }
[ -n "$REPO" ]  || { echo "❌ نمی‌توانم owner/repo را حدس بزنم؛ دومین آرگومان را بدهید: owner/repo"; exit 1; }

case "$REPO" in */*) : ;; *) echo "❌ فرمت owner/repo معتبر نیست: $REPO"; exit 1 ;; esac

OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)
case "$ARCH" in
  x86_64) ARCH=x64 ;;
  aarch64|arm64) ARCH=arm64 ;;
  *) echo "❌ معماری پشتیبانی نمی‌شود: $ARCH"; exit 1 ;;
esac

RUNNER_VERSION="v3.7.0"   # نسخه‌ای پایدار؛ در صورت نیاز جدیدتر بگذارید
DISTRO="${ARCH}"

info() { printf '\n\033[1;34m[runner]\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m[fail]\033[0m %s\n' "$*"; exit 1; }

# داکر باید بدون sudo جواب بدهد (runner به docker نیاز دارد)
docker info >/dev/null 2>&1 || fail "دسترسی داکر بدون sudo ندارید. کاربر فعلی را به گروه docker اضافه کنید و دوباره login کنید: sudo usermod -aG docker $(whoami)"

# کاربر اختصاصی برای runner (بهتر از اجرای با root)
RUNNER_USER="actions-runner"
if ! id "$RUNNER_USER" >/dev/null 2>&1; then
  info "ساخت کاربر $RUNNER_USER..."
  sudo useradd -m -s /bin/bash "$RUNNER_USER"
fi
sudo usermod -aG docker "$RUNNER_USER"

RUNNER_HOME="/home/$RUNNER_USER/actions-runner"
TARBALL="actions-runner-linux-${DISTRO}-${RUNNER_VERSION}.tar.gz"

info "دریافت پکیج runner (linux-${DISTRO}, ${RUNNER_VERSION})..."
if [ ! -f "$TARBALL" ]; then
  curl -fsSL -o "$TARBALL" "https://github.com/actions/runner/releases/download/${RUNNER_VERSION}/${TARBALL}"
fi

mkdir -p "$RUNNER_HOME"
tar -xzf "$TARBALL" -C "$RUNNER_HOME"
chown -R "$RUNNER_USER":"$RUNNER_USER" "$RUNNER_HOME"

if [ ! -f "$RUNNER_HOME/.runner" ]; then
  info "ثبت runner با نام $(hostname) و برچسب shahrbano..."
  sudo -u "$RUNNER_USER" "$RUNNER_HOME/configure.sh" \
    --url "https://github.com/$REPO" \
    --token "$TOKEN" \
    --name "shahrbano-$(hostname)" \
    --work "_work" \
    --labels "self-hosted,linux,docker,${DISTRO},shahrbano" \
    --replace
else
  info "runner قبلاً ثبت شده است؛ فقط سرویس را به‌روز می‌کنم."
fi

# ------------------------------------------------------------------ systemd
SERVICE="/etc/systemd/system/actions-runner.service"
info "تعریف سرویس systemd: actions-runner.service"
sudo tee "$SERVICE" > /dev/null <<EOF
[Unit]
Description=GitHub Actions Runner: shahrbano
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
User=${RUNNER_USER}
WorkingDirectory=${RUNNER_HOME}
ExecStart=${RUNNER_HOME}/run.sh
Restart=always
RestartSec=10
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable actions-runner.service
sudo systemctl restart actions-runner.service

sleep 5
if sudo systemctl is-active --quiet actions-runner.service; then
  info "🎉 Runner نصب و فعال شد."
  cat <<EOF

  بررسی:
    sudo systemctl status actions-runner
    sudo journalctl -u actions-runner -f

  در GitHub:
    Settings → Actions → Runners → باید "shahrbano-$(hostname)" آنلاین باشد

  حالا deploy.yml روی هر push به main روی همین سرور اجرا می‌شود.
  Secrets/Variables موردنیاز را طبق docs/CICD.md در repo تعریف کنید.
EOF
else
  fail "سرویس runner بالا نیامد: sudo journalctl -u actions-runner -n 50"
fi
