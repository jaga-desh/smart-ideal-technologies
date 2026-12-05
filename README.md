# Smart Ideal Technologies

A responsive company website built with React, Vite, Tailwind CSS, Express, and MySQL.

## Requirements

- Node.js 24 LTS; the exact Render build version is pinned in `.node-version`.
- MySQL 8 or a compatible MySQL server

## Local setup

1. Install dependencies from the project root:

   ```sh
   npm.cmd install
   ```

   On PowerShell, use the `.cmd` form if the `npm` script is blocked by execution policy.

2. Create a local environment file by copying `server/.env.example` to `server/.env`, then set local-only MySQL credentials. Never use production credentials. In PowerShell:

   ```powershell
   Copy-Item server/.env.example server/.env
   ```

3. Create the database and application tables by running `database/schema.sql` with your MySQL client. This includes the contact, admin, company profile, business-hours, session, and admin login-event tables. In PowerShell:

   ```powershell
   Get-Content .\database\schema.sql | mysql -u root -p
   ```

   In Bash:

   ```sh
   mysql -u root -p < database/schema.sql
   ```

4. Start the Vite frontend and Express API together:

   ```sh
   npm.cmd run dev
   ```

   The website runs at `http://127.0.0.1:5173`; the API runs at `http://127.0.0.1:4000`.

The Express API connects as the least-privilege `smart_ideal_app` user. `LOCAL_MYSQL_ROOT_PASSWORD` is only for local database administration and is not read by the API. Keep `server/.env` private; `.env` files and the local MySQL data directory are ignored by Git. The local development servers bind to loopback.

## Local MySQL instance

This Windows workspace uses the installed MySQL 8.4 binaries with an isolated data directory in `.local-mysql/`. The instance listens only on `127.0.0.1`; its generated CA certificate is supplied through `DB_SSL_CA` so the Node client can use TLS. If the database process is stopped, start it from PowerShell with:

```powershell
& 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe' --defaults-file='D:\smart\.local-mysql\my.ini'
```

The local root password and application password are generated for this development database only and stored in `server/.env`.

## API

- `GET /api/health` reports API status and whether MySQL is reachable.
- `POST /api/contact` validates and stores a contact inquiry. The JSON body accepts `name`, `email`, `company`, `service`, and `message`.

The Vite development server proxies `/api` requests to Express.

## Admin database setup and permissions

The additive `database/migrations/001_admin_foundation.sql` migration creates the admin and company tables, including `admin_login_events`. On local development, apply it with `npm.cmd run db:migrate:admin --workspace server`; the command is intentionally restricted to the local MySQL instance and uses the local database administrator connection. `database/schema.sql` contains the complete empty-database schema for a fresh local setup.

The runtime account uses `SELECT` on `admin_users`, `INSERT` on `admin_login_events` and `contact_submissions`, `SELECT`/`INSERT`/`UPDATE` on company profile and business hours, and `SELECT`/`INSERT`/`UPDATE`/`DELETE` on admin sessions. Successful logins append an event; the API does not update `admin_users.last_login_at` and does not need `UPDATE` on `admin_users`. The existing column remains in the schema for compatibility.

For an existing TiDB runtime account, a database administrator must add the contact-submission privileges through the approved database access process before enabling the admin page:

```sql
GRANT SELECT, INSERT, DELETE ON smart_ideal_db.contact_submissions TO '<runtime_user>'@'<runtime_host>';
```

Replace both account placeholders with the exact existing runtime account identity. This grants no access to other tables; do not grant these permissions to a public or read-only database identity.

The first administrator is provisioned locally with `npm.cmd run admin:provision --workspace server`. This command is local-only and uses a separate local administrative database connection. Do not grant the runtime account `INSERT` on `admin_users`; for TiDB Cloud, use a separately controlled provisioning identity with only the permissions needed for first-account setup.

TiDB v8.5.3 does not support column-level privileges, so runtime grants must be table-level. The migration helper uses table-level grants and does not grant `UPDATE` on `admin_users`. For TiDB Cloud, the helper's administrative connection intentionally refuses non-local hosts; apply the reviewed DDL and grants through the provider's approved database-administration process. Before creating `company_business_hours`, an authorized TiDB administrator must enable the GLOBAL `tidb_enable_check_constraint` setting if it is off; the CHECK constraints are otherwise not enforced. Do not make that cluster-wide setting change without database-owner approval.

### One-time TiDB Cloud administrator provisioning

The TiDB Cloud command is separate from the local `admin:provision` command. It requires an interactive terminal, accepts no password command-line argument, prompts for the administrator password twice with terminal echo disabled, and uses the existing Argon2id provisioning service. It rejects root, the normal `DB_USER`, and any target database other than `smart_ideal_db`. It requires a TiDB CA bundle and verifies both the certificate chain and server hostname.

Provide these environment-variable names to the provisioning process through a secret manager or protected process environment; do not save provisioning credentials in `server/.env`, shell history, or source control:

- `ADMIN_PROVISION_DB_HOST`
- `ADMIN_PROVISION_DB_PORT`
- `ADMIN_PROVISION_DB_USER` - a temporary non-root account, distinct from `DB_USER`.
- `ADMIN_PROVISION_DB_PASSWORD`
- `ADMIN_PROVISION_DB_NAME` - must be `smart_ideal_db`.
- `ADMIN_PROVISION_DB_SSL_CA` - path to the trusted TiDB CA PEM file.
- `DB_USER` - runtime account name, used only to ensure provisioning uses a different database identity.

Before running the command, have a database administrator grant the temporary account `SELECT, INSERT` on `smart_ideal_db.admin_users`. Then run `npm.cmd run admin:provision:tidb --workspace server` in a private interactive terminal. The account only checks whether an administrator already exists and inserts the Argon2id hash through a parameterized query; it never inserts plaintext passwords. Immediately afterward, have the database administrator revoke the temporary grants using the exact TiDB account identity (replace both placeholders with that account's actual username and host):

```sql
REVOKE SELECT, INSERT ON smart_ideal_db.admin_users FROM '<provisioner_user>'@'<provisioner_host>';
SHOW GRANTS FOR '<provisioner_user>'@'<provisioner_host>';
```

Confirm the account no longer has these privileges, then remove its secret from the secret manager and disable or delete the temporary database identity according to the database owner's procedure. The project does not create cloud database users, revoke grants, or change their passwords automatically.

The command prints no database credentials, administrator password, password hash, connection details, or raw database errors. Its connection uses TLS with CA validation and hostname verification. The separate temporary provisioning account must not be used by the API runtime.

## Staging configuration (Vercel and Render)

This repository contains deployment configuration only; it does not deploy or publish anything. Configure both hosting projects to use the repository root so they share the lockfile, workspace scripts, and Node.js version pin. The exact `.node-version` pin is Node.js 24.22.1. Vercel supports the `24.x` LTS major line, and the installed `argon2` package supports Node.js 22 and later.

### Vercel frontend

The root `vercel.json` is the single Vercel project configuration. It runs `npm ci`, builds with `npm run build`, and serves `client/dist`. It routes `/api` requests through the root Vercel Function in `api/proxy.mjs`, which forwards them to the HTTPS API origin supplied through `RENDER_API_ORIGIN`; no Render hostname is hard-coded in the browser or repository. It also serves the generated SEO HTML for `/about`, `/services`, and `/contact`, and routes `/admin`, `/admin/login`, and other client-side paths to the React app. API rewrites precede the SPA fallback.

Set these Vercel environment variable names for the staging build:

- `RENDER_API_ORIGIN` - the Render API HTTPS origin; configure this after creating the Render service.
- `VITE_SITE_URL` - the approved HTTPS origin for the Vercel staging site, used for canonical metadata and the sitemap.

### Render API

Use the repository root as the service root, `npm ci` as the build command, and `npm start` as the start command. Render supplies `PORT` and identifies its runtime with `RENDER`; the API binds to `0.0.0.0` on Render and retains a loopback bind with port 4000 as the local default. Express trusts one proxy hop only when running in production on Render, which allows the existing secure session cookie to recognize the HTTPS request terminated at Render.

Configure these backend environment variable names in Render:

- `NODE_ENV`
- `CLIENT_ORIGIN` - the exact HTTPS origin of the Vercel staging site.
- `ADMIN_SESSION_SECRET` - a privately generated value of at least 32 bytes.
- `DB_HOST`
- `DB_PORT`
- `DB_USER` - a dedicated least-privilege application account, never `root`.
- `DB_PASSWORD`
- `DB_NAME`
- `DB_CONNECTION_LIMIT`
- `DB_SSL_CA` - path to a mounted, trusted MySQL CA PEM file.

Production startup rejects a non-HTTPS `CLIENT_ORIGIN`, a missing or invalid `DB_SSL_CA`, and a root database user. The MySQL pool requires certificate validation and hostname identity verification in production. Upload the CA as a Render secret file and point `DB_SSL_CA` to its mounted path; do not store credentials or certificates in the repository. Provision the cloud database and its least-privilege user separately, allow the Render service to connect through the provider's network controls, and apply the existing required schema/migrations only as a separately approved database operation.

### Staging sequence

1. Provision the managed MySQL instance, its CA certificate, and a least-privilege application account.
2. Create the Render web service from the repository root and set the backend environment variables above. Confirm the deployed API health endpoint reports MySQL connected.
3. Configure the Vercel project from the repository root and set `RENDER_API_ORIGIN` and `VITE_SITE_URL` to the actual staging origins.
4. Verify API proxying, contact submission, admin session cookies, and the public/admin routes in staging before considering a production release.

No hostnames or production domains are embedded in the Vercel configuration.

## Content and brand details

The current page copy, service descriptions, and visual identity are polished starting placeholders. Replace them with client-approved company information before launch. Service cards are defined in `client/src/data/services.js`. Update the contact email and LinkedIn link in `client/src/pages/Contact.jsx` and `client/src/components/SiteFooter.jsx` once the client supplies the correct details. Replace the CSS wordmark in `client/src/components/Brand.jsx` with approved logo assets if available.

## Structure

```text
client/       React pages, shared components, styles, and Vite configuration
server/       Express API, request validation, and MySQL connection
database/     Initial MySQL schema
```
