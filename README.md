# Pfennigfuchser

Open-source invoicing for freelancers and small businesses in Germany, with valid e-invoices (XRechnung and ZUGFeRD, EN 16931).

> **Status:** early development. The app starts, but has no invoicing features yet.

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

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). A Git hook checks them.

## License

[MIT](LICENSE)
