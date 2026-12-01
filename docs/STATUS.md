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

## Done (2026-11-30, work PC)
- Camera fix: html5-qrcode sets an inline `position:relative` on `#reader`, which collapsed it to 0 px (black viewfinder). `#reader` now uses `position:absolute !important`. The qrbox is 68% of the frame, matching the `.vf` corners. Needs a real-phone recheck.
- Supervisor email rewritten from the old Power Automate template (exam info, pickup, attendance-app steps, rules, contact, signature). Per-session details are entered in an "Email details" form on the admin Links tab (localStorage `tr.emailDetails`, never in git).
- "Draft email" opens a greeting picker: Estimado/Estimada and name-word chips clicked in order give e.g. "Estimado Prof. Ana Pérez:". Choices are remembered per email (`tr.greetings`). Rooms with 2+ supervisors get ONE email to all of them, "Estimados profesores:", with each person's own link and reply-all coordination of pickup. "Copy text" is the fallback if a long mailto is truncated.

- End/Reopen registration: admin dashboard button sets Script Property `CLOSED_AT` via the new `setRegistration` action (mirrored in the mock as `db.closed_at`). While closed, supervisor and check-in calls fail with `closed` (ES.errors.closed); offline scans with `client_ts` before the close time are still accepted when they sync, later ones return status `closed` and are dropped. `setup` clears the flag. Needs a Code.gs redeploy (TODO-USER section 0).

- Not-started state: after `setup`, registration is NOT started (Script Property `STARTED_AT` unset; mock `db.started_at`). All supervisor actions except `session`, and `selfRegister`, fail with `not_started` (ES.errors.not_started) until the admin clicks Start registration, which is the same `setRegistration open:true` call as Reopen. `session` still works and returns `started`, so the roster caches on the phone before the exam (offline-tolerant); the supervisor page shows ES.sup.notStarted. The email asks supervisors to open the link once beforehand. Needs a Code.gs redeploy.

- Card QR: three formats accepted (`parseCardQr` in core.js): a bare 9-digit ID; an enrollment QR whose text starts with the ID followed by `/NAME/...`; and an identity-query QR (`Nombre: NAME - Cédula: ... - Fecha de Consulta: ...`) that has no student ID and is matched to the roster by name (`findIdsByName`: case, accent and word-order insensitive). Every scan now opens a "¿Registrar a {nombre}?" confirm sheet. Unrecognised QRs show a toast instead of doing nothing. The decoder uses the native BarcodeDetector when available. The smoke script tests all formats end-to-end with a Chromium fake camera (MJPEG).

- `/code-review` of 16b97d5 + 98cf5c3 (10 findings). Fixed: identity-query QR text decoded as Latin-1 ("CÃ©dula", "PEÃ‘A") is re-decoded in `parseCardQr`; two-supervisor rooms get "uno de los dos" pickup wording; the ambiguous-name sheet points to the ID field (Lista only shows this room); smoke scan runs honour `CHROMIUM_PATH`.
  Deliberately not fixed (nits / low risk): word-order name fallback could match a different person with the same words (the supervisor still confirms); email details persist between exams (the admin reviews every draft); a co-supervisor with no email is left out of the group email; greeting picker doesn't remember group gender; a few Spanish email strings (greetings, "Prof.", default place) live in admin.js, not i18n-es.js; smoke asserts throw instead of collecting into `errs`.

## Next
- Real-backend test done 2026-11-30 (TODO-USER section 4).
- Still untested: the GROUP mailto (longest URL) in Thunderbird, and an identity-query card whose name has Ñ or accents (TODO-USER section 5). Also real Apps Script behaviour under a burst of self check-ins.
- Optional: ponytail-review (over-engineering pass).

## Gotchas
- Thunderbird's default "Automatic" send format sends a mailto draft as plain text hard-wrapped at 72 chars (format=flowed). Outlook and Gmail show those breaks literally, so the email looks chopped. Fix: Config Editor `mail.default_send_format` = 2 (Only HTML).
- `node --test tests/` fails on Node 22; use plain `node --test`.
- The Playwright MCP needs Chrome (`npx playwright install chrome`). Without it, drive playwright-core with the cached chromium.
