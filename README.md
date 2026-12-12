# Twenty-Four

Practice for the Life in the UK test. Unofficial, offline, no account.

**Install on an iPhone**
1. Open the site in Safari and wait a few seconds.
2. Tap Share, then Add to Home Screen, then Add.
3. From then on open it from the icon, not from Safari. Each keeps its own progress.

**Change something**
1. Edit files in `app/` (questions are in `app/data/`).
2. `npm run stamp && npm test`
3. Commit, then `git push origin main && git subtree push --prefix app origin gh-pages`

Phones pick up a new version the second time they are opened with a connection.

Questions are original, written to cover the official handbook. The real questions are not published. See `SPEC.md`.
