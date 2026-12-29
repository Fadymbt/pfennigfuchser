# Pfennigfuchser

Open-source invoicing for freelancers and small businesses in Germany, with valid e-invoices (XRechnung and ZUGFeRD, EN 16931).

> **Status:** early development. Nothing to run yet.

## Development

You only need Git and Docker. Node.js and pnpm run inside a container.

```bash
git config core.hooksPath .githooks
alias pn='docker compose run --rm node pnpm'
pn install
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
