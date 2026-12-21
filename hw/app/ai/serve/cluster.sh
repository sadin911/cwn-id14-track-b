#!/usr/bin/env bash
# ระบบ Serving ของข้อ 3 บนเครื่องที่เช่า (1 โหนด × 2 GPU · vLLM) · ดัดแปลงจาก LAB 6 / LAB 7
#   cluster.sh up c1|c2|c3     c1 = 1 replica GPU 0 --max-num-seqs 1 · c2 = 1 replica GPU 0 continuous batching · c3 = 2 replica (GPU 0 :8001 · GPU 1 :8002)
#   cluster.sh kill-gpu 1      หยุด replica ของกลุ่ม GPU 1 (พอร์ต 8002) ทั้ง process group ทันที (ใช้ตอน failover)
#   cluster.sh down | status
# ทุก replica ให้บริการ 2 ชื่อ: base (Baseline ไม่ใส่ adapter) · trained (+ LoRA จาก $HW/weights/adapter)
# env: HW (~/hw) · ADAPTER · MAX_NUM_SEQS (c2/c3 · 64) · STUDENT_TAG · NGINX_MODE=udocker|native · FAKE=1 (ซ้อมด้วย fake_vllm.py)
set -u
HW=${HW:-$HOME/hw}
CODE=$(cd "$(dirname "$0")" && pwd)
RES=$HW/results/serving; LOGS=$HW/logs; RUN=$HW/run; mkdir -p "$RES" "$LOGS" "$RUN" /root/hw/results/serving 2>/dev/null
KEYFILE=$HW/api_key.env
ADAPTER=${ADAPTER:-$HW/weights/adapter}
BASE_MODEL=Qwen/Qwen3-VL-2B-Instruct
NGINX_MODE=${NGINX_MODE:-udocker}
UD="udocker --allow-root"; CNAME=hw-nginx; IMAGE=nginx:1.27
say() { echo "[cluster] $*"; }
die() { echo "[cluster] ERROR: $*" >&2; exit 1; }
http() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$1" 2>/dev/null; }

ensure_key() {
  [ -s "$KEYFILE" ] || ( umask 077; python3 -c "import secrets; print('AI_API_KEY=' + secrets.token_urlsafe(32))" > "$KEYFILE" )
  chmod 600 "$KEYFILE"; set -a; . "$KEYFILE"; set +a
  mkdir -p /root/hw/secrets; chmod 700 /root/hw/secrets
  ( umask 077; printf 'map $http_authorization $hw_auth_ok { "Bearer %s" 1; default 0; }\n' "$AI_API_KEY" > /root/hw/secrets/api_key_map.conf )
}

start_replica() {   # start_replica <gpu> <port> <max_num_seqs>
  local g=$1 p=$2 n=$3
  if [ "${FAKE:-0}" = 1 ]; then
    setsid nohup python3 "$CODE/fake_vllm.py" "$p" > "$LOGS/replica_$p.log" 2>&1 < /dev/null &
  else
    CUDA_VISIBLE_DEVICES=$g setsid nohup vllm serve "$BASE_MODEL" --served-model-name base \
      --enable-lora --lora-modules "trained=$ADAPTER" --max-lora-rank 16 --max-loras 1 \
      --max-model-len 4096 --limit-mm-per-prompt '{"image": 1, "video": 0}' --max-num-seqs "$n" \
      --gpu-memory-utilization 0.88 --max-logprobs 1 --host 127.0.0.1 --port "$p" --disable-log-requests \
      > "$LOGS/replica_$p.log" 2>&1 < /dev/null &
  fi
  echo $! > "$RUN/replica_$p.pid"
}

kill_port() {   # ฆ่าทั้ง process group (vLLM มี EngineCore เป็น process ลูกที่ถือหน่วยความจำ GPU)
  local p=$1 f=$RUN/replica_$1.pid
  [ -s "$f" ] && kill -9 -- -"$(cat "$f")" 2>/dev/null; rm -f "$f"
  pkill -9 -f -- "--port $p" 2>/dev/null; pkill -9 -f "fake_vllm.py $p" 2>/dev/null; true
}

write_conf() {   # write_conf <out> <ports...>
  local out=$1; shift; local servers="" p tg=${STUDENT_TAG:?ตั้ง STUDENT_TAG}
  for p in "$@"; do servers+="        server 127.0.0.1:$p max_fails=1 fail_timeout=10s;"$'\n'; done
  python3 - "$CODE/nginx.conf.tpl" "$out" "$tg" "$servers" <<'PY'
import sys; tpl, out, tg, servers = sys.argv[1:]
open(out, "w").write(open(tpl).read().replace("@@TAG@@", tg).replace("@@SERVERS@@", servers.rstrip("\n")))
PY
  grep -q "$AI_API_KEY" "$out" && die "API key หลุดเข้า $out"; true
}

ensure_nginx() {
  [ "$NGINX_MODE" = native ] && return
  command -v udocker >/dev/null || pip install -q --root-user-action=ignore udocker >/dev/null 2>&1 || die "ติดตั้ง udocker ไม่ได้"
  [ -d "$HOME/.udocker/bin" ] || $UD install >/dev/null 2>&1
  $UD ps 2>/dev/null | grep -q "$CNAME" || { $UD pull "$IMAGE" >/dev/null 2>&1 && $UD create --name="$CNAME" "$IMAGE" >/dev/null 2>&1 || die "สร้าง container nginx ไม่ได้"; }
  $UD setup --execmode=F3 "$CNAME" >/dev/null 2>&1
}

nginx_run() {   # nginx_run <args...> กับ $HW/nginx.active.conf
  if [ "$NGINX_MODE" = native ]; then nginx -c "$HW/nginx.active.conf" "$@"
  else $UD run --nobanner --entrypoint="" -v "$HW/nginx.active.conf":/etc/nginx/nginx.conf -v /root/hw/results/serving:/root/hw/results/serving \
         -v /root/hw/secrets:/root/hw/secrets -v /run:/run "$CNAME" /usr/sbin/nginx "$@"; fi
}

start_or_reload_nginx() {
  cp "$1" "$HW/nginx.active.conf"
  nginx_run -t > "$LOGS/nginx_test.log" 2>&1 || { cat "$LOGS/nginx_test.log"; die "nginx.conf ไม่ผ่าน -t"; }
  if [ -s /run/hw-nginx.pid ] && kill -0 "$(cat /run/hw-nginx.pid)" 2>/dev/null; then kill -HUP "$(cat /run/hw-nginx.pid)"; say "nginx reload"
  elif [ "$NGINX_MODE" = native ]; then nginx_run
  else nohup setsid $UD run --nobanner --entrypoint="" -v "$HW/nginx.active.conf":/etc/nginx/nginx.conf -v /root/hw/results/serving:/root/hw/results/serving \
         -v /root/hw/secrets:/root/hw/secrets -v /run:/run "$CNAME" /usr/sbin/nginx -g 'daemon off;' > "$LOGS/nginx_container.log" 2>&1 < /dev/null & fi
  for _ in $(seq 1 60); do [ "$(http http://127.0.0.1:8080/lb/health)" = 200 ] && return 0; sleep 0.5; done
  die "NGINX ไม่เปิดพอร์ต 8080"
}

cmd_up() {
  local cfg=${1:?c1|c2|c3} n=${MAX_NUM_SEQS:-64} ports=()
  ensure_key; ensure_nginx
  [ "${FAKE:-0}" = 1 ] || [ -f "$ADAPTER/adapter_config.json" ] || die "ไม่พบ adapter ที่ $ADAPTER"
  kill_port 8001; kill_port 8002; sleep 3
  case "$cfg" in
    c1) start_replica 0 8001 1; ports=(8001);;
    c2) start_replica 0 8001 "$n"; ports=(8001);;
    c3) start_replica 0 8001 "$n"; start_replica 1 8002 "$n"; ports=(8001 8002);;
    *) die "แบบต้องเป็น c1 c2 c3";;
  esac
  local t0=$(date +%s) p
  for p in "${ports[@]}"; do
    until [ "$(http http://127.0.0.1:$p/v1/models)" = 200 ]; do
      kill -0 "$(cat "$RUN/replica_$p.pid")" 2>/dev/null || { tail -30 "$LOGS/replica_$p.log"; die "replica $p ตาย"; }
      [ $(( $(date +%s) - t0 )) -gt 900 ] && die "replica $p ไม่พร้อมใน 900 วินาที"; sleep 2
    done
  done
  local name=nginx.conf; [ "$cfg" != c3 ] && name=nginx_$cfg.conf
  write_conf "$RES/$name" "${ports[@]}"
  start_or_reload_nginx "$RES/$name"
  say "READY $cfg ports=${ports[*]} conf=$RES/$name ($(( $(date +%s) - t0 )) s)"
}

case "${1:-}" in
  up) shift; cmd_up "$@";;
  kill-gpu) [ "${2:-}" = 1 ] || die "ใช้ได้กับ GPU 1"; kill_port 8002; say "killed GPU 1 group (8002) at $(date -u +%H:%M:%S.%3N)";;
  status) for p in 8001 8002; do echo "replica $p: $(http http://127.0.0.1:$p/v1/models)"; done; echo "nginx 8080: $(http http://127.0.0.1:8080/lb/health)";;
  down) kill_port 8001; kill_port 8002; [ -s /run/hw-nginx.pid ] && kill -QUIT "$(cat /run/hw-nginx.pid)" 2>/dev/null; say down;;
  *) sed -n 2,8p "$0"; exit 1;;
esac
