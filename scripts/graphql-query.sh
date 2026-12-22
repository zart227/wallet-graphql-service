#!/bin/sh
set -e
URL="${GRAPHQL_URL:-http://localhost:3000/graphql}"
curl -sf -X POST "$URL" \
  -H 'Content-Type: application/json' \
  -d "$1"