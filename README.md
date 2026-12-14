# Worksi

**Your career, organized.**

Worksi is an open-source job search management platform. It is being built to
help job seekers keep applications, interviews, and follow-ups organized in one
clear workspace.

## Development status

Worksi is in **Milestone 1: Project Foundation**. The initial web page introduces
the product, and the API and local database development environment are being
established. Job-search workflows are not implemented yet.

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

With PostgreSQL running, run database migrations from `apps/api` after the API
dependencies are installed:

```sh
python -m alembic upgrade head
```

No business tables or migrations have been added yet.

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
