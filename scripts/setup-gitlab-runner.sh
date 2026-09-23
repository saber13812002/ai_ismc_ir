#!/usr/bin/env bash
# ==============================================================================
# scripts/setup-gitlab-runner.sh — نصب GitLab Runner روی سرور (فقط یک‌بار)
#
# پیش‌نیاز: Docker + Docker Compose v2 و دسترسی داکر بدون sudo.
#
# استفاده (روی سرور، با کاربری که عضو گروه docker است):
#   bash scripts/setup-gitlab-runner.sh <GITLAB_URL> <REGISTER_TOKEN> [owner/repo]
#
#   GITLAB_URL      : آدرس instance — مثال: https://gitlab.com یا http://gitlab.internal
#   REGISTER_TOKEN  : از GitLab:
#                     repo → Settings → CI/CD → Runners → "New project runner"
#                     (دکمهٔ registration token را کپی کنید)
#   owner/repo      : اختیاری — مسیر پروژه (default: از remote.origin حدس زده می‌شود)
#
# خروجی: سرویس systemd "gitlab-runner" با tag: shahrbano
#         (executor: shell — هم‌سان runner فعلی GitHub Actions)
# ==============================================================================
set -euo pipefail

GITLAB_URL="${1:-}"
TOKEN="${2:-}"
REPO="${3:-$(cd "$(dirname "$0")/.." && git config --get remote.origin.url 2>/dev/null | sed -E 's#(https?://|git@)[^/:]+[:/]##; s#\.git$##')}"

info()  { printf '\n\033[1;34m[runner]\033[0m %s\n' "$*"; }
fail()  { printf '\033[1;31m[fail]\033[0m %s\n' "$*" >&2; exit 1; }

[ -n "$GITLAB_URL" ] || fail "کاربرد: bash scripts/setup-gitlab-runner.sh <GITLAB_URL> <REGISTER_TOKEN> [owner/repo]"
[ -n "$TOKEN" ]      || fail "REGISTER_TOKEN را به‌عنوان آرگومان دوم بدهید."
[ -n "$REPO" ]       || fail "cannot guess owner/repo; آرگومان سوم را بدهید: owner/repo"

case "$REPO" in */*) : ;; *) fail "فرمت owner/repo معتبر نیست: $REPO";; esac
GITLAB_URL="${GITLAB_URL%/}"

# داکر باید بدون sudo جواب بدهد (job deploy مستقیم docker compose می‌زند)
docker info >/dev/null 2>&1 || fail "دسترسی داکر بدون sudo ندارید: sudo usermod -aG docker $(whoami)  و سپس logout/login"

# ------------------------------------------------------------------ کاربر runner
RUNNER_USER="gitlab-runner"
if ! id "$RUNNER_USER" >/dev/null 2>&1; then
  info "ساخت کاربر $RUNNER_USER..."
  sudo useradd -m -s /bin/bash "$RUNNER_USER"
fi
sudo usermod -aG docker "$RUNNER_USER"

ARCH=$(uname -m)
case "$ARCH" in
  x86_64)  ARCH=amd64 ;;
  aarch64|arm64) ARCH=arm64 ;;
  *) fail "معماری پشتیبانی نمی‌شود: $ARCH";; esac

RUNNER_HOME="/home/$RUNNER_USER/gitlab-runner"

# دانلود باینری مستقیم (نسخهٔ جاری) از مخزن رسمی GitLab
info "دریافت باینری GitLab Runner (linux-${ARCH})..."
mkdir -p "$RUNNER_HOME"
cd /tmp
curl -fsSL -o "gitlab-runner-linux-${ARCH}" "https://gitlab-runner-downloads.s3.amazonaws.com/binaries/gitlab-runner-linux-${ARCH}"
cp "gitlab-runner-linux-${ARCH}" "$RUNNER_HOME/gitlab-runner"
chmod +x "$RUNNER_HOME/gitlab-runner"
chown -R "$RUNNER_USER":"$RUNNER_USER" "$RUNNER_HOME"
RUNNER_VERSION="$("$RUNNER_HOME/gitlab-runner" --version | awk '{print $2}' || echo 'unknown')"
info "نصب شد: $RUNNER_VERSION"

# ------------------------------------------------------------------ register
if [ ! -f "$RUNNER_HOME/.gitlab-runner_gitlab-runner-registration" ] && [ ! -f "$RUNNER_HOME/config.toml" ]; then
  info "ثبت runner با نام shahrbano-$(hostname) و tag: shahrbano..."
  sudo -u "$RUNNER_USER" "$RUNNER_HOME/gitlab-runner" register \
    --non-interactive \
    --url "$GITLAB_URL" \
    --token "$TOKEN" \
    --executor "shell" \
    --tag-list "shahrbano" \
    --name "shahrbano-$(hostname)" \
    --builds-dir "/home/$RUNNER_USER/builds" \
    --limit 2
else
  info "runner قبلاً ثبت شده است؛ فقط سرویس را به‌روز می‌کنم."
fi

# ------------------------------------------------------------------ systemd
SERVICE="/etc/systemd/system/gitlab-runner.service"
info "تعریف سرویس systemd: gitlab-runner.service"
sudo tee "$SERVICE" > /dev/null <<EOF
[Unit]
Description=GitLab Runner: shahrbano
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
User=${RUNNER_USER}
WorkingDirectory=${RUNNER_HOME}
ExecStart=${RUNNER_HOME}/gitlab-runner run
Restart=always
RestartSec=10
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable gitlab-runner.service
sudo systemctl restart gitlab-runner.service

sleep 5
if sudo systemctl is-active --quiet gitlab-runner.service; then
  info "🎉 Runner نصب و فعال شد."
  cat <<EOF

  بررسی:
    sudo systemctl status gitlab-runner
    sudo journalctl -u gitlab-runner -f

  در GitLab:
    repo → Settings → CI/CD → Runners → باید "shahrbano-$(hostname)" آنلاین (green dot) باشد

  حالا .gitlab-ci.yml روی هر push به شاخهٔ پیش‌فرض روی همین سرور اجرا می‌شود.
  Variables موردنیاز را طبق docs/GITLAB-CI.md در repo تعریف کنید.
EOF
else
  fail "سرویس runner بالا نیامد: sudo journalctl -u gitlab-runner -n 50"
fi
