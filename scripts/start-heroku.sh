#!/bin/sh
set -eu

export DATA_STORE_PATH="${DATA_STORE_PATH:-/app/data/store.json}"

mkdir -p /tmp/nginx_client_body /tmp/nginx_proxy /tmp/nginx_fastcgi /tmp/nginx_uwsgi /tmp/nginx_scgi

# Start two FastAPI worker nodes sharing synchronized JSON store
INSTANCE_ID="heroku-az1-node1" uvicorn app.main:app --host 127.0.0.1 --port 8001 --proxy-headers --forwarded-allow-ips="*" &
PID1=$!

INSTANCE_ID="heroku-az2-node2" uvicorn app.main:app --host 127.0.0.1 --port 8002 --proxy-headers --forwarded-allow-ips="*" &
PID2=$!

trap 'kill "$PID1" "$PID2" 2>/dev/null || true' EXIT INT TERM

# Wait briefly until both backend nodes respond
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:8001/api/info >/dev/null 2>&1 && curl -sf http://127.0.0.1:8002/api/info >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

LISTEN_PORT="${PORT:-8080}"
sed "s/__PORT__/${LISTEN_PORT}/g" /etc/nginx/heroku.nginx.conf.template > /tmp/nginx.conf

exec nginx -c /tmp/nginx.conf -g "daemon off;"
