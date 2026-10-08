#!/usr/bin/env bash
# ==============================================================================
# scripts/healthcheck.sh — چک سلامتِ یک‌دستوری همهٔ اجزای پروژه
#
# استفاده (روی سرور، از ریشهٔ استک):
#   bash scripts/healthcheck.sh
#
# هر خط خروجی: ✅/❌ + نام + جزئیات کوتاه — آخرش خلاصهٔ pass/fail.
# Exit code: 0 اگر همه pass، وگرنه 1.
#
# همهٔ مقادیر با env قابل override است (پیش‌فرض‌ها داخل کد):
#   LITELLM_URL          پیش‌فرض http://127.0.0.1:4000
#   LITELLM_API_KEY      پیش‌فرض خالی
#   LITELLM_PLANNER_MODEL    پیش‌فرض qwen38
#   LITELLM_ANSWERER_MODEL   پیش‌فرض qwen38
#   LITELLM_EMBED_MODEL      پیش‌فرض Qwen3-Embedding-4B
#   LLM_TIMEOUT        ثانیه (پیش‌فرض 60)
#   NEO4J_CONTAINER    نام کانتینر Neo4j (پیش‌فرض: auto-detect از تصویر/پورت)
#   NEO4J_USER         پیش‌فرض neo4j
#   NEO4J_PASSWORD     پیش‌فرض neo4j (روی سرور حتماً env بدهید)
#   NEO4J_BOLT_PORT    پیش‌فرض 7687
#   NEO4J_CHUNK_LABEL  پیش‌فرض Chunk
#   NEO4J_TOKEN_LABEL  پیش‌فرض Token
#   GRADIO_URL         پیش‌فرض http://127.0.0.1:8989
#   DISK_FAIL_PCT      آستانهٔ درصد اشغال دیسک (پیش‌فرض 90)
#   RAM_FAIL_PCT       آستانهٔ درصد مصرف RAM (پیش‌فرض 90)
#   ADMIN_URL          برای چک CORS زندهٔ بک‌اند (اختیاری)
# ==============================================================================
set -uo pipefail

LITELLM_URL="${LITELLM_URL:-http://127.0.0.1:4000}"
LITELLM_API_KEY="${LITELLM_API_KEY:-}"
LITELLM_PLANNER_MODEL="${LITELLM_PLANNER_MODEL:-qwen38}"
LITELLM_ANSWERER_MODEL="${LITELLM_ANSWERER_MODEL:-qwen38}"
LITELLM_EMBED_MODEL="${LITELLM_EMBED_MODEL:-Qwen3-Embedding-4B}"
LLM_TIMEOUT="${LLM_TIMEOUT:-60}"
NEO4J_CONTAINER="${NEO4J_CONTAINER:-}"
NEO4J_USER="${NEO4J_USER:-neo4j}"
NEO4J_PASSWORD="${NEO4J_PASSWORD:-neo4j}"
NEO4J_BOLT_PORT="${NEO4J_BOLT_PORT:-7687}"
NEO4J_CHUNK_LABEL="${NEO4J_CHUNK_LABEL:-Chunk}"
NEO4J_TOKEN_LABEL="${NEO4J_TOKEN_LABEL:-Token}"
GRADIO_URL="${GRADIO_URL:-http://127.0.0.1:8989}"
DISK_FAIL_PCT="${DISK_FAIL_PCT:-90}"
RAM_FAIL_PCT="${RAM_FAIL_PCT:-90}"
ADMIN_URL="${ADMIN_URL:-}"

PASS=0
FAIL=0
ok()   { printf '✅ %-28s %s\n' "$1" "$2"; PASS=$((PASS+1)); }
bad()  { printf '❌ %-28s %s\n' "$1" "$2"; FAIL=$((FAIL+1)); }
warn() { printf '⏭  %-28s %s\n' "$1" "$2"; }
section() { printf '\n--- %s ---\n' "$1"; }

# پورت .env ریشه (اگر موجود بود) را بخوان
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_VAL() { grep -E "^$1=" "$ROOT_DIR/.env" 2>/dev/null | head -n1 | cut -d= -f2- || true; }
BACKEND_PORT="$(ENV_VAL BACKEND_PORT)";  BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="$(ENV_VAL FRONTEND_PORT)"; FRONTEND_PORT="${FRONTEND_PORT:-3000}"
SITE_PORT="$(ENV_VAL SITE_PORT)"; SITE_PORT="${SITE_PORT:-3001}"

port_open() { # host port — اتصال TCP روی 127.0.0.1:port (subshell خودکار fd را می‌بندد)
  (exec 3<>"/dev/tcp/127.0.0.1/$2") 2>/dev/null
}

# ==============================================================================
section "1) Docker containers (app + neo4j)"
# ==============================================================================
if ! command -v docker >/dev/null 2>&1; then
  bad "docker" "دستور docker پیدا نشد"
else
  # --- استک app (سرویس‌های compose ریشه) ---
  cd "$ROOT_DIR" 2>/dev/null || true
  for svc in mysql backend nginx frontend site; do
    cid="$(docker compose ps -q "$svc" 2>/dev/null | head -n1 || true)"
    if [ -z "$cid" ]; then
      bad "docker:$svc" "کانتینر پیدا نشد (compose ps)"
      continue
    fi
    info="$(docker inspect --format '{{.State.Status}} health={{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo "inspect-failed")"
    state="${info%% *}"
    health="${info##*health=}"
    if [ "$state" = "running" ]; then
      if [ "$health" = "unhealthy" ]; then
        bad "docker:$svc" "running ولی health=unhealthy"
      elif [ "$health" = "starting" ]; then
        bad "docker:$svc" "running ولی health=starting (هنوز آماده نیست)"
      else
        ok "docker:$svc" "running (health=$health)"
      fi
    else
      bad "docker:$svc" "state=$state (health=$health)"
    fi
  done

  # --- neo4j (خارج از compose این رپو — auto-detect) ---
  if [ -z "$NEO4J_CONTAINER" ]; then
    NEO4J_CONTAINER="$(docker ps --format '{{.Names}}\t{{.Image}}' 2>/dev/null | awk -F'\t' '$2 ~ /neo4j/ {print $1; exit}')"
    [ -z "$NEO4J_CONTAINER" ] && \
      NEO4J_CONTAINER="$(docker ps --format '{{.Names}}\t{{.Ports}}' 2>/dev/null | awk -F'\t' -v p="$NEO4J_BOLT_PORT" 'index($2, ":" p) {print $1; exit}')"
  fi
  if [ -z "$NEO4J_CONTAINER" ]; then
    bad "docker:neo4j" "کانتینر Neo4j پیدا نشد (NEO4J_CONTAINER را env بدهید)"
  else
    nstate="$(docker inspect --format '{{.State.Status}} health={{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$NEO4J_CONTAINER" 2>/dev/null || echo unknown)"
    nst="${nstate%% *}"
    if [ "$nst" = "running" ]; then
      if port_open 127.0.0.1 "$NEO4J_BOLT_PORT"; then
        ok "docker:neo4j" "$NEO4J_CONTAINER running, bolt:$NEO4J_BOLT_PORT باز ($nstate)"
      else
        bad "docker:neo4j" "$NEO4J_CONTAINER running ولی bolt:$NEO4J_BOLT_PORT باز نیست"
      fi
    else
      bad "docker:neo4j" "$NEO4J_CONTAINER state=$nst"
    fi
  fi

  # --- پورت‌های سرویس‌های app ---
  for pp in "backend:$BACKEND_PORT" "frontend:$FRONTEND_PORT" "site:$SITE_PORT"; do
    name="${pp%%:*}"; port="${pp##*:}"
    if port_open 127.0.0.1 "$port"; then
      code="$(curl -s -o /dev/null -m 5 -w '%{http_code}' "http://127.0.0.1:${port}/" 2>/dev/null || echo 000)"
      ok "port:${name}:$port" "باز (HTTP $code)"
    else
      bad "port:${name}:$port" "پورت روی 127.0.0.1 باز نیست"
    fi
  done
fi

# ==============================================================================
section "2) Neo4j (اتصال، دیتابیس‌ها، Chunk/Token، vector indexes)"
# ==============================================================================
if [ -n "${NEO4J_CONTAINER:-}" ] && docker inspect "$NEO4J_CONTAINER" >/dev/null 2>&1; then
  cypher() {
    docker exec -T "$NEO4J_CONTAINER" cypher-shell -u "$NEO4J_USER" -p "$NEO4J_PASSWORD" --format plain "$1" 2>&1
  }
  if ! cypher "RETURN 1 AS ok;" | grep -q "1"; then
    bad "neo4j:connect" "اتصال/autentikasi با cypher-shell ناموفق (NEO4J_USER/NEO4J_PASSWORD را چک کنید)"
  else
    ok "neo4j:connect" "cypher-shell وصل شد (bolt:$NEO4J_BOLT_PORT)"

    DBS="$(cypher 'SHOW DATABASES;' | tail -n +2 | tr -s ' ' | awk '{print $1}' | grep -v '^database$' | grep -vE '^[0-9]+$' | sort | uniq | tr '\n' ',' | sed 's/,$//')"
    if [ -n "$DBS" ]; then
      ok "neo4j:databases" "$DBS"
    else
      warn "neo4j:databases" "لیست خالی/نامعتبر"
    fi

    CH="$(cypher "MATCH (n:${NEO4J_CHUNK_LABEL}) RETURN count(n);" | tail -n1 | tr -dc '0-9')"
    TK="$(cypher "MATCH (n:${NEO4J_TOKEN_LABEL}) RETURN count(n);" | tail -n1 | tr -dc '0-9')"
    if [[ "$CH" =~ ^[0-9]+$ && "$TK" =~ ^[0-9]+$ ]]; then
      ok "neo4j:counts" "${NEO4J_CHUNK_LABEL}=${CH}, ${NEO4J_TOKEN_LABEL}=${TK}"
    else
      bad "neo4j:counts" "شمارش ${NEO4J_CHUNK_LABEL}/${NEO4J_TOKEN_LABEL} ناموفق (برچسب‌ها را چک کنید: NEO4J_CHUNK_LABEL/NEO4J_TOKEN_LABEL)"
    fi

    VI="$(cypher 'SHOW VECTOR INDEXES;' | tail -n +2 | grep -v '^\s*$' | tr '\n' ' ' | tr -s ' ')"
    if [ -z "$VI" ]; then
      # فالی‌بک برای نسخه‌های قدیمی‌تر Neo4j
      VI="$(cypher 'CALL db.index.vector.list() YIELD name, state RETURN name + " (" + state + ")";' | tail -n +2 | tr '\n' ' ' | tr -s ' ')"
    fi
    if [ -n "$VI" ]; then
      ok "neo4j:vector-indexes" "$VI"
    else
      bad "neo4j:vector-indexes" "هیچ vector index پیدا نشد"
    fi
  fi
else
  bad "neo4j:*" "کانتینر Neo4j در دسترس نیست؛ بخش Neo4j رد شد"
fi

# ==============================================================================
llm_ping() { # name model endpoint payload
  local name="$1" model="$2" path="$3" payload="$4"
  local args=(-s -o /dev/null -m "$LLM_TIMEOUT" -w '%{http_code}' -X POST "$LITELLM_URL$path" \
    -H 'Content-Type: application/json' -d "$payload")
  [ -n "$LITELLM_API_KEY" ] && args+=(-H "Authorization: Bearer $LITELLM_API_KEY")
  local code
  code="$(curl "${args[@]}" 2>/dev/null || true)"
  code="${code:-000}"
  if [ "$code" = "200" ]; then
    ok "$name" "model=$model → HTTP 200 ($LITELLM_URL$path)"
  else
    bad "$name" "model=$model → HTTP $code ($LITELLM_URL$path)"
  fi
}

section "3) LLM planner (LiteLLM)"
llm_ping "llm:planner" "$LITELLM_PLANNER_MODEL" "/chat/completions" \
  "{\"model\":\"$LITELLM_PLANNER_MODEL\",\"messages\":[{\"role\":\"user\",\"content\":\"ping\"}],\"max_tokens\":1,\"temperature\":0}"

section "4) LLM answerer (LiteLLM)"
llm_ping "llm:answerer" "$LITELLM_ANSWERER_MODEL" "/chat/completions" \
  "{\"model\":\"$LITELLM_ANSWERER_MODEL\",\"messages\":[{\"role\":\"user\",\"content\":\"ping\"}],\"max_tokens\":1,\"temperature\":0}"

section "5) Embedding (LiteLLM + aبعاد بردار)"
EMBED_ARGS=(-s -m "$LLM_TIMEOUT" -X POST "$LITELLM_URL/embeddings" -H 'Content-Type: application/json' \
  -d "{\"model\":\"$LITELLM_EMBED_MODEL\",\"input\":\"healthcheck\"}")
[ -n "$LITELLM_API_KEY" ] && EMBED_ARGS+=(-H "Authorization: Bearer $LITELLM_API_KEY")
EMB_OUT="$(curl "${EMBED_ARGS[@]}" 2>/dev/null || true)"
EMB_CODE="$(printf '%s' "$EMB_OUT" | grep -q '"data"' && echo 200 || echo 000)"
if [ -n "$EMB_OUT" ] && printf '%s' "$EMB_OUT" | grep -q '"data"'; then
  DIM=""
  if command -v jq >/dev/null 2>&1; then
    DIM="$(printf '%s' "$EMB_OUT" | jq -r '.data[0].embedding | length' 2>/dev/null || true)"
  fi
  if [ -z "$DIM" ]; then
    # فالی‌بک بدون jq: طول آرایه از تعداد کامماهای اولین بردار
    DIM="$(printf '%s' "$EMB_OUT" | sed -n 's/.*"embedding":\[\(.*\)\].*/\1/p' | head -n1 | awk -F',' '{print NF}')"
  fi
  if [[ "$DIM" =~ ^[0-9]+$ && "$DIM" -gt 0 ]]; then
    ok "llm:embedding" "model=$LITELLM_EMBED_MODEL → dims=$DIM"
  else
    bad "llm:embedding" "model=$LITELLM_EMBED_MODEL پاسخ گرفت ولی dims خوانده نشد"
  fi
else
  bad "llm:embedding" "model=$LITELLM_EMBED_MODEL → بدون پاسخ ($LITELLM_URL/embeddings)"
fi

# ==============================================================================
section "6) Gradio UI ($GRADIO_URL)"
# ==============================================================================
G_CODE="$(curl -s -o /dev/null -m 10 -L -w '%{http_code}' "$GRADIO_URL/" 2>/dev/null || true)"
G_CODE="${G_CODE:-000}"
if [ "$G_CODE" = "200" ] || [ "$G_CODE" = "302" ] || [ "$G_CODE" = "304" ]; then
  ok "gradio" "HTTP $G_CODE ($GRADIO_URL)"
else
  bad "gradio" "HTTP $G_CODE ($GRADIO_URL)"
fi

# ==============================================================================
section "7) دیسک و RAM"
# ==============================================================================
DISK_PCT="$(df -P -x tmpfs -x devtmpfs "$ROOT_DIR" 2>/dev/null | tail -n1 | awk '{gsub(/%/,"",$5); print $5}' || true)"
if [[ "$DISK_PCT" =~ ^[0-9]+$ ]]; then
  if [ "$DISK_PCT" -lt "$DISK_FAIL_PCT" ]; then
    ok "disk" "$DISK_PCT% پر (آستانه $DISK_FAIL_PCT%)"
  else
    bad "disk" "$DISK_PCT% پر ≥ آستانه $DISK_FAIL_PCT%"
  fi
else
  bad "disk" "خواندن df ناموفق"
fi
RAM_PCT="$(free 2>/dev/null | awk '/^Mem:/ {printf "%d", ($3/$2)*100}')"
if [[ "$RAM_PCT" =~ ^[0-9]+$ ]]; then
  if [ "$RAM_PCT" -lt "$RAM_FAIL_PCT" ]; then
    ok "ram" "${RAM_PCT}% مصرفی (آستانه $RAM_FAIL_PCT%)"
  else
    bad "ram" "${RAM_PCT}% مصرفی ≥ آستانه $RAM_FAIL_PCT%"
  fi
else
  bad "ram" "خواندن free ناموفق"
fi

# ==============================================================================
# (اختیاری) اگر ADMIN_URL دامنهٔ واقعی است: CORS زندهٔ بک‌اند برای همان origin
# ==============================================================================
if [ -n "$ADMIN_URL" ] && ! printf '%s' "$ADMIN_URL" | grep -qE '^(http://)?(localhost|127\.0\.0\.1)'; then
  section "8) CORS زنده برای origin پنل ($ADMIN_URL)"
  CORS_HDRS="$(curl -s -m 10 -D - -o /dev/null -X OPTIONS \
    -H "Origin: $ADMIN_URL" \
    -H 'Access-Control-Request-Method: POST' \
    -H 'Access-Control-Request-Headers: authorization,content-type' \
    "http://127.0.0.1:${BACKEND_PORT}/api/auth/login" 2>/dev/null || true)"
  ALLOWED="$(printf '%s' "$CORS_HDRS" | grep -i '^access-control-allow-origin:' | head -n1 | tr -d '\r' | awk '{print $2}')"
  if [ "$ALLOWED" = "$ADMIN_URL" ]; then
    ok "cors:preflight" "allow-origin=$ALLOWED"
  else
    bad "cors:preflight" "allow-origin='${ALLOWED:-<خالی>}' ≠ $ADMIN_URL"
  fi
fi

# ==============================================================================
section "خلاصه"
# ==============================================================================
TOTAL=$((PASS+FAIL))
if [ "$FAIL" -eq 0 ]; then
  printf '✅ SUMMARY: %d/%d pass\n' "$PASS" "$TOTAL"
  exit 0
else
  printf '❌ SUMMARY: %d pass / %d fail (از %d)\n' "$PASS" "$FAIL" "$TOTAL"
  exit 1
fi
