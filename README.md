# AI-SDLC Demo Website

A deliberately small static web page (welcome message, current date, light/dark theme toggle) used to demonstrate an AI-assisted software development lifecycle end to end, from requirements to deployment on Azure Static Web Apps (Free plan). The page is plain HTML, CSS and one classic script: no framework, no bundler, no runtime dependencies (see `docs/adr/ADR-0001-plain-static-stack.md`).

This repository holds only the application, its tests, and its architecture artifacts. The AI-SDLC framework itself lives in a separate repository and nothing from it is stored here.

Current state: repository scaffold (story S-1). `src/index.html` is a placeholder; page content, date, and theme behaviour arrive in later stories (see `docs/backlog.md`).

## Prerequisites

- Node.js: the version in `.nvmrc` (currently 26, the Node.js LTS line; CI uses the same file). Install it with your preferred version manager, for example `nvm use`.
- No global packages are needed. All tooling is installed locally by `npm ci`.

## Commands

```
npm ci                          # install dev dependencies from the lockfile
npx playwright install chromium # one-time download of the test browser
npm run serve                   # serve src/ at http://127.0.0.1:4173/ (pass a port: npm run serve -- 8080, or set PORT)
npm test                        # run the automated tests (Playwright, headless Chromium)
```

`npm test` starts the same static server automatically and is identical to the CI command (`npx playwright test`). The HTML report is written to `playwright-report/` (open it with `npx playwright show-report`).

## Repository layout

```
.github/            CI workflow (test.yml, required check `test`) and Dependabot config
.ai-sdlc/           AI-SDLC coordinator state (not part of the application)
docs/               requirements, backlog, architecture, and ADRs (docs/adr/)
src/                the deployable site (Static Web Apps app_location); nothing else is deployed
tests/              Playwright specs and tests/static-server.mjs (dependency-free local server)
playwright.config.js
package.json, package-lock.json   dev dependencies only
.nvmrc              pinned Node.js LTS used locally and in CI
```

Planned later (not present yet): `src/styles.css`, `src/app.js`, `src/staticwebapp.config.json` (security headers, applied automatically by the local server once it exists), and `infra/` plus the provisioning and deployment workflows (story S-12).

## Adding tests

Add a `tests/<name>.spec.js` file using `@playwright/test`. Specs use the `baseURL` from `playwright.config.js`, so `page.goto('/')` loads the local page. Set emulation (clock, time zone, colour scheme, viewport) per spec with `test.use` or a fresh context. Existing scaffold checks are in `tests/scaffold.spec.js`.

## Review-time mutation check

For the date and theme stories, reviewers confirm that the tests really detect regressions: locally hardcode a date, or remove the `localStorage.setItem` call, and observe at least one failing test. This is a manual review step, not automated (architecture section 10).

## Security notes

The repository is public. Never commit tokens, keys, or `.env` files; the scaffold test scans the repository for secret-like patterns. The pull-request CI workflow has read-only permissions and no cloud access. No deployment credential is stored in GitHub (ADR-0006).

## Gate 3 one-time bootstrap runbook (human, Milestone 0.4)

Documentation only; nothing here is run by the pipeline or by the AI agents. These steps need Owner or User Access Administrator rights on the Azure subscription and Entra application-creation rights, which the pipeline must never have. Details: `docs/architecture.md` section 5.3 and ADR-0006.

1. Create the resource group in the chosen region.
2. Create the Entra app registration and service principal; add a federated identity credential bound to `repo:dvlsadvc8/ai-sdlc-test:environment:production`; do not create a client secret.
3. Assign `Contributor` to the service principal on the resource group only.
4. Apply the `CanNotDelete` lock on the resource group.
5. In GitHub: create the `production` environment with the required reviewer and a deployment branch restriction to `main`; add the three identifier secrets (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`) and the three variables (`AZURE_RESOURCE_GROUP`, `AZURE_LOCATION`, `SWA_NAME`); confirm the `main` ruleset requires the `test` check and a pull request.

After Gate 3 approval the human dispatches `provision.yml`, then `deploy-swa.yml`, approving each environment deployment.
