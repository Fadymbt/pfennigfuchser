# Pfennigfuchser

[![CI](https://github.com/Fadymbt/pfennigfuchser/actions/workflows/ci.yml/badge.svg)](https://github.com/Fadymbt/pfennigfuchser/actions/workflows/ci.yml)

Open-source invoicing for freelancers and small businesses in Germany, with valid e-invoices (XRechnung and ZUGFeRD, EN 16931).

> **Status:** early development. You can sign up and add your business, but there are no invoices yet.

## Run it locally

You only need Git and Docker. Node.js, pnpm and PostgreSQL run in containers.

```bash
git clone https://github.com/Fadymbt/pfennigfuchser.git
cd pfennigfuchser
docker compose up -d --wait
```

- Web app: http://localhost:5173
- API docs: http://localhost:5173/api/docs

Stop everything with `docker compose down`.

## Development

```bash
git config core.hooksPath .githooks
alias pn='docker compose run --rm node pnpm'
```

| Command           | What it does                      |
| ----------------- | --------------------------------- |
| `pn lint`         | Finds likely bugs with ESLint     |
| `pn format`       | Formats all files with Prettier   |
| `pn format:check` | Checks formatting without changes |
| `pn typecheck`    | Checks types in every package     |
| `pn test`         | Runs the tests in every package   |
| `pn build`        | Builds the API and the web app    |

The tests use a real PostgreSQL, so start it first with `docker compose up -d --wait db`.

After changing `apps/api/prisma/schema.prisma`, create a migration with `pn --filter api db:migrate --name what_changed`.

To see all businesses under `/manage`, give an account operator access with `pn --filter api operator add erika@example.com`.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). A Git hook and CI check them.

## Project structure

| Path                | Contents                                         |
| ------------------- | ------------------------------------------------ |
| `apps/api`          | Fastify API with Zod schemas and OpenAPI docs    |
| `apps/web`          | React app with Vite, Tailwind CSS and shadcn/ui  |
| `packages/einvoice` | VAT and totals, used by the API and the web app  |
| `docker`            | Development image with the right Node.js version |

## Design decisions

- **Fastify with Zod:** one schema per endpoint gives validation, TypeScript types and API docs, so they cannot drift apart.
- **One origin for page and API:** the web server forwards `/api`, so login cookies work without CORS.
- **Everything in Docker:** every developer uses the same versions, and CI starts the same stack.
- **Prisma 7 instead of 8:** 8.0 came out days before this project started and lacks most nested writes, which invoices with lines need.
- **Tests on a real database:** unique keys and cascades are database rules, so a mock could not prove them.
- **Sessions instead of JWT:** a session row can be deleted, so logging out works at once. The database only holds a hash of the token.
- **argon2id from Node.js itself:** the hash that OWASP recommends first, without a native package to build.
- **Pinned CI actions:** workflows use commit hashes, because a tag can be moved to different code.
- **Money in cents:** prices are whole numbers, because decimal numbers in JavaScript are not exact (0.1 + 0.2 is not 0.3).
- **One calculation for totals:** the browser and the API run the same code, so the total on the screen is the total on the invoice. VAT is rounded once per rate, as EN 16931 expects.
- **No build step for the API:** Node.js 26 runs TypeScript directly. CI checks the types separately.
- **Sent invoices are locked twice:** the API refuses changes, and a trigger in PostgreSQL does too. To undo an invoice, a second document cancels it.
- **Invoice numbers without gaps:** the number comes from a locked row in the same transaction. A PostgreSQL sequence would lose a number if sending fails.
- **Operators see little:** the management page gets names, sign-up dates and numbers, never clients, invoices or bank details. The access is only given on the server.
- **One place for the look:** colors, fonts and headings are in `apps/web/src/index.css`, everything else is in `apps/web/src/components`. ESLint rejects styles in pages.

## License

[MIT](LICENSE)
