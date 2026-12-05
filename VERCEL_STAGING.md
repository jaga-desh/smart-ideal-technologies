# Vercel staging configuration

The repository root is the Vercel project root. Keep the root npm workspace
install so the checked-in root `package-lock.json` remains authoritative for
both `client` and `server` workspaces.

## Vercel project settings

In **Project Settings → Build and Deployment**, use:

| Setting | Value |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | `.` (repository root) |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `client/dist` |

If the dashboard treats the repository root as the default, leave Root
Directory at that default. Do not set it to `client`; that would bypass the
root workspace lockfile and the root build script. These values are also
declared in `vercel.json`.

## Environment variables

Set these in **Project Settings → Environment Variables** for each applicable
deployment environment:

- `VITE_SITE_URL` — required at build time by the existing SEO generation.
  Set it to the actual HTTPS origin assigned to the Vercel deployment (no
  guessed or placeholder production URL). Rebuild after changing it.
- `RENDER_API_ORIGIN` — required at function runtime. Set it to the actual
  HTTPS origin of the Render API, with no path, query, or fragment. The
  project intentionally does not contain a Render hostname.

`RENDER_API_ORIGIN` is read only by the Vercel API proxy function and is not
embedded in the browser bundle. The proxy forwards `/api` requests to that
configured origin, preserves the request method, body, query, cookies, and
upstream response headers (including the backend's Helmet headers), and does
not forward client-supplied forwarded-IP headers. It returns generic errors
without exposing upstream details. API responses are marked `private, no-store`.

The Render backend's existing `CLIENT_ORIGIN` must match the actual HTTPS
Vercel site origin used by the browser. Keep all existing Render database,
session, and other backend environment variables configured only in Render.

## Routing and headers

`vercel.json` sends `/api` and `/api/*` to the proxy before the SPA fallback.
The proxy constructs the upstream path below `/api` from the matched path and
uses only the configured HTTPS origin. `/about`, `/services`, and `/contact`
continue to resolve to their generated SEO HTML files. `/admin` and other
client routes resolve through the React SPA entry point.

The Vercel headers preserve the existing cache policy from
`client/public/_headers`, including immutable caching for `/assets/*`, and set
conservative static-site security headers. Backend security headers are
passed through by the API proxy. No Content Security Policy is added because
the current site uses external font and map resources and inline structured
data.

Use only this root `vercel.json` configuration. Vercel project configuration
does not combine multiple config files; the obsolete `vercel.mjs` has been
removed so the deployment uses the same JSON configuration present in the
repository.
