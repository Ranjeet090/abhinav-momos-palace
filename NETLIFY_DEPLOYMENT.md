# Netlify deployment and data migration

The site now serves its React frontend as static assets and runs the existing API
through a Netlify Function. PostgreSQL is provisioned by Netlify Database, and
admin-uploaded images are stored in the persistent `restaurant-uploads` Netlify
Blobs store.

## Environment variables

Set these in Netlify's environment-variable settings with **Functions** scope:

| Variable | Requirement |
| --- | --- |
| `SESSION_SECRET` | Required; use a random string of at least 32 characters. |
| `PRIMARY_ADMIN_EMAIL` | Required for initializing the primary admin. |
| `PRIMARY_ADMIN_PASSWORD` | Required for initializing the primary admin; at least 12 characters. |

Netlify Database supplies `NETLIFY_DB_URL` to Functions. Do not put database
connection strings or real credentials in `netlify.toml`, `.env.example`, or
Git. `.env` is ignored by Git.

Generate a session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

For local development, copy `.env.example` to `.env` and replace the example
values. Keep `.env` local.

## Local development

Use Node.js 22 or newer and install dependencies with `npm install`. Run:

```powershell
npm run dev
```

Open `http://localhost:8888`. Netlify Dev runs Vite and routes `/api/*` and
`/uploads/*` to the local Function. Apply the versioned schema to the local
Netlify Database:

```powershell
npx netlify database migrations apply
```

To import the existing local SQLite data into that local database while Netlify
Dev is running:

```powershell
$env:NETLIFY_DB_URL = (netlify database connect --json | ConvertFrom-Json).connection_string
npm run import:sqlite -- --dry-run
npm run import:sqlite
Remove-Item Env:NETLIFY_DB_URL
```

The importer refuses to write if any destination data tables already contain
rows. It imports IDs, bcrypt hashes, menu records, settings, feedback, and audit
history in one PostgreSQL transaction, then updates identity sequences. It
leaves the SQLite source files unchanged. Existing uploaded files under `uploads`
are copied to Netlify Blobs with their original keys, so stored `/uploads/...`
URLs continue to work. A dry run lists source counts and checks that the target
tables are empty.

## First Netlify deployment and data import

1. Create a Netlify site connected to this GitHub repository. Keep `main` as the
   production branch.
2. Create a Netlify Database for the site, or allow the first deploy to
   provision it. The checked-in migration under
   `netlify/database/migrations/` creates the PostgreSQL schema automatically
   during deploy.
3. Add `SESSION_SECRET`, `PRIMARY_ADMIN_EMAIL`, and
   `PRIMARY_ADMIN_PASSWORD` in Netlify's Functions environment scope. Do not
   use the values from a checked-in file; set them in Netlify's UI.
4. Deploy once so Netlify can apply the migration and expose the production
   database. Before directing customers to the site, set `NETLIFY_DB_URL` in a
   trusted local shell to the production database connection string obtained
   from Netlify Database. Never commit or paste that string into source control.
5. From the original workspace, run the dry run and importer against that
   production connection. The ignored `data/restaurant.sqlite` must still be
   present on this machine; it is intentionally not committed to Git.
6. Run `npm run init-primary-admin` against the same database. The script reads
   the primary admin values from local `.env`, stores a bcrypt hash, and is safe
   to re-run for that primary account.
7. Verify the public menu and admin login on the Netlify URL. Then configure
   the custom domain or announce the site.

For local Blob upload testing, link the workspace to a Netlify site with
`npx netlify link`; an unlinked local site has no Blobs credentials and uploads
return an explicit `503`. For a migration that includes uploaded files, the
standalone importer also needs `NETLIFY_SITE_ID` and `NETLIFY_AUTH_TOKEN` in its
local environment so it can write to the site's Blobs store. The current local
`uploads` directory contains no files. Never put the auth token in Git or a
client-side variable.

Production deploys use Netlify's production database branch; Deploy Previews use
separate database branches. Confirm the connection string points to the
intended branch before running the one-time import.

## Admin accounts

There is no public signup endpoint. Existing admins and bcrypt password hashes
are imported from SQLite. The dashboard can create and remove non-primary
admins after an authenticated admin signs in.

To initialize or reset the primary admin, set `PRIMARY_ADMIN_EMAIL` and
`PRIMARY_ADMIN_PASSWORD` in local `.env`, set `NETLIFY_DB_URL` to the intended
database, and run:

```powershell
npm run init-primary-admin
```

For a non-primary account, use:

```powershell
npm run create-admin -- owner@example.com "Use-a-strong-password"
```

The Netlify Functions environment variables are server-side only. Updating
production environment variables requires a new deploy; running the
initialization script updates the database password hash.

## GitHub and Netlify deployment

Review the changes and ensure `.env` and local `data/` remain ignored:

```powershell
git status --short
git add -A
git status --short
git commit -m "Migrate app to Netlify Functions and Database"
git push origin main
```

Confirm `.env` and `data/` are not staged before committing.
Netlify build settings are in `netlify.toml`: `npm run build`, publish `dist`,
and Functions in `netlify/functions`. API and upload rewrites run before the
single-page-app fallback, so direct navigation and refreshes continue to work.

## Behavior and constraints

- The API remains on the same origin as the frontend. PostgreSQL stores the
  restaurant data and PostgreSQL-backed sessions; Netlify Blobs stores uploads.
- Uploaded images are limited to 4 MB and verified as JPEG, PNG, WebP, or GIF.
  The limit stays below Netlify Functions' buffered request-size ceiling.
- Existing login sessions are not imported; admins must sign in again after
  migration.
- A production database and Netlify site are required to verify remote
  persistence and Blobs behavior. The local SQLite source remains available as
  a backup and is not deleted by the migration.

## Validation report

Validated locally against Netlify Dev and its PostgreSQL emulator:

- Frontend production build and Netlify Function bundle completed successfully.
- Applied the versioned schema, dry-ran the importer, and imported the source
  database. Counts matched: 8 categories, 27 menu items, 2 admins, 1 settings
  row, 25 audit entries, and 1 feedback entry. The SQLite source remained
  unchanged.
- Smoke-tested valid and invalid login, PostgreSQL session storage and logout,
  unauthorized admin access, category/item CRUD, prices and availability,
  settings, admin create/password-change/delete, feedback persistence and
  throttling, audit reads, upload authorization/type/signature/size checks, and
  direct page navigation/refresh.
- A successful Blobs write/read could not be tested because this workspace is
  not linked to a Netlify site. The API returns an explicit `503` until Blobs
  credentials are available in that environment.
- No production deployment or post-deploy persistence test was performed.
- `npm run lint` could not run because ESLint is not installed in this
  repository; the frontend TypeScript/Vite production build passed.
- `npm audit --omit=dev` found no production dependency advisories. The full
  audit reports 11 advisories in the Netlify CLI development toolchain; npm's
  suggested forced fix would downgrade the CLI across a major version, so it
  was not applied.
