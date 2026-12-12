#!/usr/bin/env bash
# Build the site and deploy worker "reinss" to https://reins.20plus.app.
# Auth order: CLOUDFLARE_API_TOKEN, then the local OAuth session in .tmp/home,
# then the normal wrangler config.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
site="$root/apps/site"

astro="$site/node_modules/.bin/astro"
[ -x "$astro" ] || astro="$root/node_modules/.bin/astro"
wrangler="$site/node_modules/.bin/wrangler"
[ -x "$wrangler" ] || wrangler="$root/node_modules/.bin/wrangler"

if [ ! -x "$astro" ] || [ ! -x "$wrangler" ]; then
  echo "Missing site dependencies. Run: pnpm install" >&2
  exit 1
fi

deploy=("$wrangler" deploy)
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  session="$root/.tmp/home/Library/Preferences/.wrangler/config/default.toml"
  if [ -f "$session" ]; then
    deploy=(env HOME="$root/.tmp/home" "$wrangler" deploy)
  fi
fi

echo "Building apps/site/dist"
(cd "$site" && "$astro" build)

echo "Deploying worker reinss to https://reins.20plus.app"
if ! (cd "$site" && "${deploy[@]}"); then
  cat >&2 <<'MSG'
Cloudflare deploy failed.
If the error is auth: run `wrangler login` once, or export CLOUDFLARE_API_TOKEN,
then rerun ./scripts/deploy-cloudflare.sh.
MSG
  exit 1
fi
