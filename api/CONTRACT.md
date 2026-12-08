# Rainers Secret Santa

The API owns one 2026 family draw with Leo, Malcolm, Ramzay, Theo, Sandy, Kathy and Joy. It never returns everybody's pairings. The existing Neon project is reused with a separate `santa` Function and `santa_*` tables; no other game tables are changed.

- GET `/health`: public readiness with protocol 3.
- GET `/event`: `{event:{names,remainingCount,drawnCount,revision,generation}}`. `names` is the fixed seven-person roster, always complete and in the same order. Counts disclose only overall progress. No public response includes recipient availability, giver completion identities, assignment maps or claim keys. Wheel slices have no participant mapping; the animation lands on a decorative random slice independently of the private recipient.
- GET `/me`: requires `Authorization: Bearer <64 lowercase hex characters>` generated with browser cryptographic randomness. Returns `{result:null,event}` or `{result:{name,recipient},event}` for the caller's own claim. No token appears in URLs.
- POST `/spin {name,generation}`: same bearer. A database row lock serializes draws. Only remaining recipients that permit completion of all remaining non-self draws are eligible. A cryptographically random eligible recipient is committed with the giver and SHA-256 token hash. Matching token retries return the existing result; a token used for another name or a name claimed by another token receives 409. No reroll is permitted within a generation. Legacy clients without a generation can spin only in generation 1; all subsequent draws require the current generation. Requests must match the current generation, so a delayed pre-reset spin cannot consume a name from the new draw.

Name selection is a trust-based first claim, not verified identity. Whoever first spins for a name locks that giver. Keep the same browser/storage to reopen a result. Clearing storage loses result access but never unlocks the name. Each person uses their own browser/device; one browser cannot draw for multiple people.

Errors `{error}`: 400 invalid input, 401 invalid/missing bearer, 403 untrusted Origin, 409 claimed name/browser, 413 oversized request, 429 rate limit, 503 temporary failure. Bodies limited to 2 KiB; authenticated operations limited per hashed token/minute. CORS permits GitHub Pages and local development. Responses are no-store.

Schema creation seeds only a missing draw; deployment never resets an existing draw. Full-draw integration tests run on the separate development branch. Production verification uses read-only checks without changing existing assignments.


## Password-protected reset

POST `/reset {password,generation}` requires the usual browser bearer and the configured server-only `SANTA_RESET_PASSWORD`. The password is never returned or bundled in the frontend. A constant-time hashed comparison checks the password. All reset attempts share a limit of eight per minute. Wrong passwords return 403 without changing the draw.

Reset takes the same database row lock as spin, checks the supplied generation, empties every assignment and claim, increments generation and revision, and returns `{event,result:null}`. A repeated/stale reset gets 409 instead of erasing a later draw. Public events now include `generation` (legacy state defaults to 1). All clients discard old results and cancel pending wheel animations when a new generation arrives. Existing browser keys can spin again after reset. Deploys still preserve all results; production reset testing must not clear real draws.

The picker and roster always show every participant without per-person completion markers, disabled options or completion accessibility text. Name selection remains trust-based: attempting a name that is already claimed is rejected, so an intentional claimant can probe availability; verified identity/private invitations would be required to eliminate that limitation. Existing results and reset password are preserved.
