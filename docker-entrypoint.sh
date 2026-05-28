#!/bin/sh
set -e

set -- \
  "--mcp-transport" "http" \
  "--http-host" "${HTTP_HOST:-0.0.0.0}" \
  "--http-port" "${HTTP_PORT:-3001}" \
  "--http-path" "${HTTP_PATH:-/mcp}"

if [ -n "${HTTP_API_KEY:-}" ]; then
  set -- "$@" "--http-api-key" "${HTTP_API_KEY}"
fi

if [ -n "${SSH_CONFIG_FILE:-}" ]; then
  set -- "$@" "--config-file" "${SSH_CONFIG_FILE}"
fi

exec node build/index.js "$@"
