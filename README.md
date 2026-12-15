# Worksi

**Your career, organized.**

Worksi is an open-source job search management platform. It is being built to
help job seekers keep applications, interviews, and follow-ups organized in one
clear workspace.

## Development status

**Milestone 5: Career Activity Management is in progress.** Signed-in users can
review application progress, manage interviews and assessments for each
application, organize general and application-linked follow-up tasks, and keep
reusable recruiter contacts. Application pages include an activity timeline,
and the dashboard highlights task counts and upcoming deadlines. Milestone
verification and completion are still in progress.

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
development data as well, run `docker compose down --volumes`.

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
Application records, career records, and contacts are private to the signed-in
account. Removing an application deletes its related interviews, assessments,
application-linked tasks, timeline events, and contact links; reusable
contacts and general tasks remain.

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
```

The API health tests use mocked database checks and do not require a live
database. Docker Compose provides the integration environment for manually
checking database connectivity.

## License

Worksi is distributed under the Apache License 2.0. See [LICENSE](./LICENSE).
