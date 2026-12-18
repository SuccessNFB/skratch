#!/bin/sh
# Start the ICEKEY by SUCCESSNFB production build at http://localhost:3000.
# The standalone server reads no .env file, so this script loads .env.local.
set -e
cd "$(dirname "$0")"
set -a
. ./.env.local
set +a
PORT=3000 HOSTNAME=127.0.0.1 NODE_ENV=production exec node .next/standalone/server.js
