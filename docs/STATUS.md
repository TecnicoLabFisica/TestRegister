# Status

Update at the end of every work session (either machine).

## Decisions
- Backend: Google Apps Script + Sheet (work Google account). Self-check-in: rotating HMAC QR (60 s). Supervisor links: mailto drafts opened in Thunderbird (sent manually) + printable sheet. Public repo, PII git-ignored. Supervisor/student UI in Spanish.
- Nothing is emailed automatically: the admin page opens one `mailto:` draft per supervisor and the admin reviews and sends it (the backend has no mail permission).
- `assigned_supervisors.csv` schema defined by us: `name,email,classroom,expected_students` (no real example yet).

## Done (2026-11-25, laptop)
- Phase 1: scaffold (repo, CLAUDE.md, env, agent, e2e skill, API contract).
- Phase 2: `site/js/core.js` + node tests + synthetic fixtures.
- Phase 3: Apps Script backend (`apps-script/Code.gs`), tested against in-memory Sheets fakes only.
- Phase 4: frontend (admin / supervisor / checkin pages, mock backend, outbox). The E2E walkthrough passes in mock mode at 390×844.
- Phase 5: `.github/workflows/pages.yml` (tests, then deploy `site/`).
- Dashboard and supervisor counter use the room's roster count as the denominator (not the supervisors' summed expected_students).

- Phase 6: `/code-review` (medium) fixed 10 findings, including sheets with more than 1000 rows (the real roster has 1284).
- Repo pushed. Pages is live at https://tecnicolabfisica.github.io/TestRegister/ and CI is green.
- Apple-style redesign plus features: supervisor roster search and tap-to-register, bottom sheets, admin KPI tiles, room drill-down and student search. Scripted E2E in `tests/e2e/smoke.cjs`.

## Next
- Work PC: deploy Apps Script per `docs/SETUP.md`, set `site/config.js`, then do a real-backend smoke test (own email as supervisor, scan own card).
- Untested so far: real camera scanning (check that the viewfinder overlay lines up with html5-qrcode's scan box), the print layout, real Apps Script behaviour (setNumberFormat, display values, quotas, lock contention under a burst of self check-ins).
- Optional: ponytail-review (over-engineering pass).

## Gotchas
- `node --test tests/` fails on Node 22; use plain `node --test`.
- The Playwright MCP needs Chrome (`npx playwright install chrome`). Without it, drive playwright-core with the cached chromium.
