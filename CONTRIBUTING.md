# Contributing to Worksi

Thank you for helping improve Worksi. Contributions should follow the product
scope and technical decisions in `docs/PRD.md`, `docs/ARCHITECTURE.md`,
`docs/DESIGN.md`, and `docs/ROADMAP.md`.

## Before you start

- Check the roadmap and open discussions or issues to avoid duplicating work.
- Keep changes within the current milestone unless the maintainers agree
  otherwise.
- Do not add credentials, `.env` files, or other secrets to a change.

## Development

Follow the setup steps in [README.md](./README.md). Run the frontend lint,
typecheck, test, and production build checks for web changes. Run Pytest and
Ruff lint/format checks for API changes. Run dependency audits when dependency
changes are involved. Update relevant documentation and tests with behavior
changes.

When a change affects browser workflows, also run `npm run test:e2e` from
`apps/web` with the PostgreSQL container running. The tests start their own API
and web server and use a separate database, so development data is untouched.
See [Tests and checks](./README.md#tests-and-checks) for the one-time setup.

Keep pull requests focused and describe the motivation, the changes, and the
checks you ran. Do not include unrelated formatting or generated files.

## Code of conduct

Be respectful, constructive, and welcoming in all project discussions and
contributions.
