# Rainers Secret Santa

A minimal Christmas draw for **Leo, Malcolm, Ramzay, Theo, Sandy, Kathy and Joy**. GitHub Pages serves the mobile-friendly wheel; an independent Neon Function (`santa`) and `santa_*` Postgres tables store the shared draw.

## How to play

Each person opens the site on **their own phone/browser**, chooses their own name, and spins once. The wheel has anonymous slices; the private result reveals their gift recipient. Assigned recipients leave the pool on the server, and people who have spun cannot draw again. Nobody draws themselves, and the algorithm preserves a valid final draw for the last person. Matching retries reopen the saved result instead of rerolling.

Use **Hide my name** for privacy. Return on the same browser to reopen the result. Keep browser data until Christmas: losing the browser key does not unlock a second spin. Names are selected on trust, without passwords; the first spin claims a name. The wheel and roster never identify who has spun or which recipients remain. Public API responses contain only the fixed roster and aggregate counts. The slice animation has no participant mapping. Name selection is still trust-based; verified identities or private invitations would be needed to prevent someone deliberately probing already-claimed names.

## Development

- `npm install`, `npm run dev` (port 5180)
- `npm test` (eight rule tests, including all 1,854 non-self assignments for a fixed giver order)
- `npx tsc --noEmit`, `npm run build` (static output in `docs/`, relative asset paths)
- Ignored `.env.local` and `.env.main` hold branch database connections. Never commit them. The frontend has only the public API origin in `config.js`.
- `node --env-file=.env.local --import tsx scripts/migrate.ts` creates only missing tables/draws and preserves existing results.
- `neon deploy --project-id dawn-firefly-45573336 --branch dev --env .env.local --no-env-pull` deploys only this repository's `santa` Function. Repeat with `--branch main --env .env.main` after validation.

The new service shares the existing Neon project without changing X O or 21 Cards. It needs no email service, login provider, or browser API key. The footer has a password-protected **Reset all** control for the organizer. It clears all results and unlocks all seven names, including previously used browser keys. The password is checked only on the server using `SANTA_RESET_PASSWORD` in ignored environment files; it is not included in the public frontend. Reset updates other open screens and invalidates old in-flight spin requests. Normal deploys never reset the draw.

## Reproducible checks

The API contract is [api/CONTRACT.md](api/CONTRACT.md). Saved read-only Postman requests in `postman/collections/santa/` check service identity, exact participants, omitted assignment maps and unauthorized private-result access. `postman collection run postman/collections/santa --report-events=false` runs 12 assertions locally; no cloud workspace binding is required. Postman initialization created local scaffolding only.

Full-draw tests **consume the development draw only**:

1. `node --env-file=.env.local --import tsx scripts/reset-dev.ts --development-only`
2. `API_URL=https://br-divine-cloud-bhyqtj9e-santa.compute.c-10.eu-central-1.aws.neon.tech node scripts/check-api.mjs`
3. Reset development again, point `config.js` at the development API, start Vite, then run `PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/check-browser.cjs`. Browser QA requires Playwright and the local Google Chrome installation.

The reset helper refuses production credentials. API checks cover concurrent unique draws, duplicate retries, per-name/per-browser locking, private recovery and CORS. Browser checks cover rotation, simultaneous claims, all seven participants, hide/reveal, refresh recovery, completed state, connection failure and phone/tablet/desktop widths.

Production verification uses **read-only** checks and preserves all existing family assignments.

Published privacy smoke check (read-only): `PLAYWRIGHT_PATH=/path/to/node_modules/playwright TEST_URL=https://ninojacobs.github.io/rainers-secret-santa/ node scripts/check-published.cjs`. It checks anonymous slices and an unmarked roster, supports any current draw progress, and blocks spin requests entirely.

Reset checks: run `scripts/check-reset.mjs` with the development API and ignored `.env.local`, then use `scripts/reset-dev.ts --development-only` before `scripts/check-reset-browser.cjs`. Successful reset tests are restricted to development. The production draw is preserved during deployment.
