# Reins site

Landing page and documentation for Reins. Astro + Starlight, with React islands from
`@reinss/ui`.

## Requirements

- Node >= 22.23.4 (Astro 7). Use Node 24.
- pnpm 10.34.9 from the repository root.

## Develop

```bash
pnpm install
pnpm --filter @reinss/site dev
```

Open http://localhost:4321. Docs live at `/docs`, the landing page at `/`.

## Build

```bash
pnpm --filter @reinss/site build
```

Output goes to `apps/site/dist`. The root `pnpm build` excludes this package so the rest of
the repository still builds on Node 22.

## Deploy

```bash
./scripts/deploy-cloudflare.sh
```

The script builds `dist` and deploys worker `reinss`. It uses `CLOUDFLARE_API_TOKEN` when set,
otherwise the local wrangler session. If auth has expired: `wrangler login`, then rerun.

The Worker is `reinss` in the Cloudflare account that `wrangler whoami` reports. Static assets
come from `dist`; there is no server code.

## Custom domain

`reins.20plus.app` works only when `20plus.app` is a zone in the same Cloudflare account.

1. Cloudflare dashboard, with the account from `wrangler whoami`: **Add a site**, enter
   `20plus.app`, choose the Free plan.
2. Copy the two nameservers Cloudflare shows.
3. At the registrar for `20plus.app`, replace the nameservers with those two. Wait for the zone
   status to become **Active**.
4. The custom domain is already declared in `wrangler.jsonc`:

   ```jsonc
   "routes": [{ "pattern": "reins.20plus.app", "custom_domain": true }]
   ```

5. Deploy again:

   ```bash
   pnpm --filter @reinss/site exec wrangler deploy
   ```

Cloudflare creates the DNS record and certificate for the custom domain.

## Downloads

The page serves macOS builds from `public/downloads`:

| File | Build |
| --- | --- |
| `Reins_0.1.0_aarch64.dmg` | Apple silicon |
| `Reins_0.1.0_x64.dmg` | Intel |
| `Reins_0.1.0_aarch64.app.zip` | Apple silicon, zip fallback |
| `Reins_0.1.0_x64.app.zip` | Intel, zip fallback |

Regenerate the app bundles from the repository root:

```bash
pnpm --filter @reinss/desktop build -- --bundles app
```

`tauri build --bundles dmg` fails in a sandboxed shell because Finder times out. Create the
disk images directly instead:

```bash
hdiutil create -volname Reins \
  -srcfolder apps/desktop/src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Reins.app \
  -ov -format UDZO apps/site/public/downloads/Reins_0.1.0_aarch64.dmg
```

Repeat for `x86_64-apple-darwin` and `Reins_0.1.0_x64.dmg`.

The app needs Node 22 and Trail 0.28 on the user machine. Builds are unsigned.
