# Worksi

**Your career, organized.**

Worksi is an open-source job search management platform. It is being built to
help job seekers keep applications, interviews, and follow-ups organized in one
clear workspace.

## Development status

**Milestone 7: Quality and Release Preparation is in progress.** Signed-in users can
manage private career documents, reuse them across applications, and export
their structured career data as CSV or ZIP files. Worksi also supports
application tracking, interviews, assessments, follow-up tasks, reusable
contacts, and activity timelines.
Local quality checks, container startup, migrations, and API health checks are
verified. Browser-driven full-stack testing and GitHub Actions run history
remain to be verified externally.

## Technology

- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui-compatible
  tokens, Lucide React, React Hook Form, Zod, TanStack Query, and Vitest.
- **API:** Python, FastAPI, Pydantic, SQLAlchemy, Alembic, and Pytest.
- **Database and tooling:** PostgreSQL, Docker Compose, and GitHub Actions.

## Prerequisites

- Node.js 22.12 or newer and npm.
- Python 3.12 or newer.
- Docker Engine with the Docker Compose plugin, for the containerized local
  database and API.

## Local setup

From the repository root, create a local environment file:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux:

```sh
cp .env.example .env
```

Review `.env` and set a local-only `DATABASE_PASSWORD`. The optional
`DATABASE_EXPOSED_PORT` changes the database port published on your computer;
the API-to-database port remains `5432`. Do not commit `.env`.

The frontend also needs the API URL for both browser requests and server-side
session checks. In `apps/web`, create `.env.local` with:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
API_BASE_URL=http://localhost:8000
```

In production, set `APP_ENV=production` and `SESSION_COOKIE_SECURE=true`. Keep
`CORS_ORIGINS` set to the exact trusted frontend origin. The default
`SESSION_COOKIE_SAME_SITE=lax` is suitable when the frontend and API are on the
same site. Cross-site deployments require HTTPS and
`SESSION_COOKIE_SAME_SITE=none`.

### Start PostgreSQL and the API with Docker Compose

```sh
docker compose up --build -d
docker compose ps
```

The API waits until PostgreSQL passes its health check. Check the API and
database status at <http://localhost:8000/api/v1/health>. The endpoint returns
HTTP 200 when the database is reachable and HTTP 503 with separate API and
database status fields when it is not.

Stop the services while retaining database data:

```sh
docker compose down
```

The database uses the named `worksi-postgres-data` volume. To remove that
development data as well, run `docker compose down --volumes`. Private
documents use the separate `worksi-document-data` volume mounted in the API
container at `/var/lib/worksi/documents`; both named volumes survive
`docker compose down` and are removed by `docker compose down --volumes`.
Back up this document volume separately from the PostgreSQL volume. For a
host-run API, `DOCUMENT_STORAGE_PATH` defaults to `.local/documents`. The
`DOCUMENT_MAX_UPLOAD_SIZE_BYTES` setting defaults to 10 MiB and cannot exceed
100 MiB.

### Run the frontend

```sh
cd apps/web
npm ci
npm run dev
```

Open <http://localhost:3000>. Other useful commands, run from `apps/web`:

```sh
npm run lint
npm test
npm run build
```

### Run the API locally

Use Python 3.12 or newer. From `apps/api`, create and activate a virtual
environment, then install the project and its development tools:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
```

On macOS or Linux, use `python3 -m venv .venv` and
`source .venv/bin/activate` instead.

The local API reads database settings from the root `.env` file regardless of
the current directory. Ensure `DATABASE_HOST=localhost` when connecting to the
Compose database from the host. Start PostgreSQL only with
`docker compose up -d db` while developing the API locally; if you started the
full Compose stack, stop its API container first with `docker compose stop api`.
Start the API from `apps/api`:

```sh
uvicorn app.main:app --reload
```

The health endpoint is <http://localhost:8000/api/v1/health>; interactive API
documentation is available at <http://localhost:8000/docs>.

With PostgreSQL running, apply the account and application migrations from
`apps/api`:

```sh
python -m alembic upgrade head
```

Create an account at <http://localhost:3000/register>, sign in at
<http://localhost:3000/login>, and manage your account at
<http://localhost:3000/settings>. After signing in, the dashboard is available
at <http://localhost:3000/app>. Use
<http://localhost:3000/app/applications> to add and manage opportunities, then
switch between the list and Kanban views. Each application includes its
company and role details, current status, and a read-only history of status
changes. Application pages also support multiple interview rounds and
assessments, linked tasks, reusable contacts, and an event timeline. Use
<http://localhost:3000/app/tasks> to manage follow-ups and reminders, or
<http://localhost:3000/app/contacts> to search and manage reusable contacts.
Use <http://localhost:3000/app/documents> to upload private PDF, DOCX, DOC, TXT,
PNG, JPG, or JPEG career documents, edit their metadata, and download or delete
them. The default upload limit is 10 MiB. Documents can be reused across
applications; removing an association does not delete the file. The
<http://localhost:3000/app/data-export> page exports applications, companies,
interviews, assessments, tasks, contacts, application status history, and
application-contact associations. A single dataset downloads as UTF-8 CSV;
multiple datasets download as a ZIP of separate CSV files. Uploaded document
bytes are not included in exports. Application records, career records,
contacts, and documents are private to the signed-in account. Removing an
application deletes its related interviews, assessments, application-linked
tasks, timeline events, and contact/document links; reusable contacts,
documents, and general tasks remain.

The API uses a database-backed revocable session with an HttpOnly cookie. A
session expires after seven days by default. The API returns a CSRF token in
the `X-CSRF-Token` response header; the frontend keeps it in memory and sends
it on authenticated state-changing requests. No session token is stored in
browser storage.

## Tests and checks

From `apps/web`, run `npm test`, `npm run lint`, and `npm run build`.
From `apps/api`, activate its virtual environment and run:

```sh
pytest
ruff check .
ruff format --check .
```

The frontend also has an explicit `npm run typecheck` check. The API package
includes `pip-audit` for dependency vulnerability checks.

Browser end-to-end tests use Playwright. They need the API's Python environment
from [Run the API locally](#run-the-api-locally) in `apps/api/.venv` (without
one, the `python` on your `PATH` is used) and the PostgreSQL container:

```sh
docker compose up -d db
```

Then, from `apps/web`, install the Chromium browser once and run the tests:

```sh
npx playwright install chromium
npm run test:e2e
```

The tests never use development data, and development servers can stay running:

| | Development | End-to-end tests |
| --- | --- | --- |
| Web server | port 3000 | port 3100 |
| API | port 8000 | port 8100 |
| Database | `DATABASE_NAME` (`worksi`) | `worksi_e2e` |
| Documents | Docker volume or `.local/documents` | `.local/e2e-documents` |

Each run starts its own API and web server, recreates the `worksi_e2e` database
in the same PostgreSQL container, applies all migrations, and empties the test
document directory. The last run's data stays available for debugging until the
next run. The run stops before changing any data if development is configured to
use the test database or an overlapping document directory. It also stops if port
3100 or 8100 is already in use.

The tests read the database host, port, user, and password from `.env`. The user
must be allowed to create databases, which the Compose user is. If you changed
`DATABASE_EXPOSED_PORT`, set `DATABASE_PORT` to the same value in the terminal
running the tests, for example `$env:DATABASE_PORT = "5433"` in PowerShell.

The API health tests use mocked database checks and do not require a live
database. Docker Compose provides the integration environment for manually
checking database connectivity.

## Backup and recovery

Worksi has two separate persistent data stores:

- PostgreSQL contains users, applications, career records, document metadata,
  session state, and export source data.
- The `worksi-document-data` named Docker volume contains private uploaded
  document bytes outside PostgreSQL.

Create and test PostgreSQL backups regularly while the database container is
running, for example:

```sh
docker compose exec -T db pg_dump -U worksi -d worksi -Fc \
  > worksi-postgres-backup.dump
```

Back up private document storage separately. A volume backup can be prepared
with a temporary container, for example:

```sh
docker run --rm \
  -v worksi_worksi-document-data:/data \
  -v "${PWD}:/backup" \
  alpine tar czf /backup/worksi-documents-backup.tar.gz -C /data .
```

Replace `worksi_worksi-document-data` with the exact document-volume name
reported by `docker volume ls` when needed.

For recovery:

1. Start PostgreSQL, restore the database dump into a compatible PostgreSQL
   database, and confirm the Alembic revision.
2. Restore the document archive into the document-data volume.
3. Start the API and verify the health endpoint and a private document download.

Preserve consistency between the database and document backup windows. A
database restore must include metadata that matches the restored document
bytes; restore both together whenever possible. Document and PostgreSQL backups
should be encrypted in storage and access-controlled.

## License

Worksi is distributed under the Apache License 2.0. See [LICENSE](./LICENSE).
