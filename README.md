# zara

Internal tool for team TSM at Nav. It collects syk-inn feedback, produksjonsvakt tools and team
utilities such as office days and quizzes in one place.

Production runs at <https://zara.ansatt.nav.no> and development at <https://zara.ansatt.dev.nav.no>.

## Getting Started

### Prerequisites

- [mise](https://mise.jdx.dev), which installs Node 24 and Yarn
- Docker
- `NPM_AUTH_TOKEN` set to a GitHub token with `read:packages`, for the `@navikt` packages

### Installing

```sh
mise install
yarn
docker compose up -d
yarn dev
```

The app runs at <http://localhost:3005> and logs you in as a mock user with full access.

Run the migrations and add some test feedback:

```sh
curl -X POST localhost:3005/api/internal/dev/pg-migrations
curl -X POST localhost:3005/api/internal/dev/new-feedback
```

The other dev actions are listed in `src/app/api/internal/dev/[action]/route.tsx`.

## Running the tests

```sh
yarn test
yarn lint
yarn tsc
```

A pre-commit hook formats, lints and type-checks staged files.

## Deployment

GitHub Actions deploys `main` to dev and prod on Nais. Branches named `dev/*` deploy to dev only.

## Built With

- [Next.js](https://nextjs.org) and [Aksel](https://aksel.nav.no)
- [PostgreSQL](https://www.postgresql.org) and [Valkey](https://valkey.io)
- [Nais](https://nais.io)

## Authors

Team TSM. See also the [contributors](https://github.com/navikt/zara/graphs/contributors).

## License

MIT, see [LICENSE.md](LICENSE.md).

## Contact

Questions can be raised as [GitHub issues](https://github.com/navikt/zara/issues). Nav employees can
reach us on Slack in `#team-symfoni-værsågod`.
