# Rainers Secret Santa

The API owns one 2026 family draw with Leo, Malcolm, Ramzay, Theo, Sandy, Kathy and Joy. It never returns everybody's pairings. The existing Neon project is reused with a separate `santa` Function and `santa_*` tables; no other game tables are changed.

- GET `/health`: public readiness with protocol 1.
- GET `/event`: `{event:{names,remaining,drawn,revision}}`. Remaining contains unassigned recipients; drawn contains givers who already spun. This reflects names disappearing from the wheel. Public availability changes may allow observers to infer a draw; no public list of pairings exists.
- GET `/me`: requires `Authorization: Bearer <64 lowercase hex characters>` generated with browser cryptographic randomness. Returns `{result:null,event}` or `{result:{name,recipient},event}` for the caller's own claim. No token appears in URLs.
- POST `/spin {name}`: same bearer. A database row lock serializes draws. Only remaining recipients that permit completion of all remaining non-self draws are eligible. A cryptographically random eligible recipient is committed with the giver and SHA-256 token hash. Matching token retries return the existing result; a token used for another name or a name claimed by another token receives 409. No reroll or public reset endpoint.

Name selection is a trust-based first claim, not verified identity. Whoever first spins for a name locks that giver. Keep the same browser/storage to reopen a result. Clearing storage loses result access but never unlocks the name. Each person uses their own browser/device; one browser cannot draw for multiple people.

Errors `{error}`: 400 invalid input, 401 invalid/missing bearer, 403 untrusted Origin, 409 claimed name/browser, 413 oversized request, 429 rate limit, 503 temporary failure. Bodies limited to 2 KiB; authenticated operations limited per hashed token/minute. CORS permits GitHub Pages and local development. Responses are no-store.

Schema creation seeds only a missing draw; deployment never resets an existing draw. Full-draw integration tests run on the separate development branch. Production verification reads the untouched seven-person draw without consuming names.
