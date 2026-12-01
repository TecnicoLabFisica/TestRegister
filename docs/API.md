# Backend API contract

This is the single contract shared by `apps-script/Code.gs` (the real backend) and the mock in `site/js/api.js`. Change both together.

## Request and response format
Every call is `POST <APPS_SCRIPT_URL>` with `Content-Type: text/plain` and body `JSON.stringify({action, ...params})`.
- Success: `{ ok: true, ...data }`.
- Failure: `{ ok: false, error: "<code>", message: "<Spanish, user-displayable>" }`. Error codes:
  - `bad_admin_key`
  - `bad_token`
  - `not_started` (registration has not been started yet; `setup` leaves it not started until `setRegistration open:true`)
  - `closed` (registration was ended by the admin; see `setRegistration`)
  - `bad_code` (the self-check-in code has expired or is invalid)
  - `bad_request`
  - `not_setup`
  - `busy` (lock timeout: the client should retry)
  - `server_error`

## Data
- Student: `{id, name, email, assignment, class, faculty, career, assigned_classroom}`, with `id` a 9-digit string.
- Supervisor: `{name, email, classroom, expected_students, token}`.
- Registration:

  | Field | Value |
  |---|---|
  | `id` | |
  | `classroom` | where the student was registered |
  | `registered_at` | ISO; the client timestamp |
  | `received_at` | ISO; server time |
  | `registered_by` | supervisor name, or `"autoregistro"` |
  | `method` | `scan` \| `manual` \| `self` |
  | `status` | `ok` \| `wrong_room` \| `unknown` |
  | `client_id` | |

## Admin actions (each needs `adminKey`)
| action | params | returns |
|---|---|---|
| `setup` | `students[]`, `supervisors[]` (without tokens) | `{supervisors[]}` with tokens. **Replaces** all data and clears registrations. |
| `listSupervisors` | | `{supervisors[]}` |
| `dashboard` | | `{classrooms:[{classroom, expected, registered, wrong_room, unknown, supervisors:[names]}], totals:{students, registered, wrong_room, unknown, absent}, started_at, closed_at}`. `started_at` is an ISO timestamp, or `''` while not started. `closed_at` is an ISO timestamp, or `''` while registration is open. |
| `setRegistration` | `open: bool` | `{started_at, closed_at}`. `open:true` is Start and Reopen: it sets `STARTED_AT` if missing (an existing value is kept) and clears `CLOSED_AT`. `open:false` stores the close time (script property `CLOSED_AT`; an existing value is kept). While not started, every supervisor action except `session` (including `register`) and `selfRegister` fail with `not_started`. While closed, `session`, `classroomStatus`, `selfCode` and `selfRegister` fail with `closed`. `register` still answers `ok`, but only items whose `client_ts` is strictly before `closed_at` are processed (offline scans made before the end); any other item gets `{client_id, id, status:'closed', duplicate:false}` and is not stored. `setup` clears both flags, so registration is not started again. |
| `report` | | `{rows}`: the output of `buildReport(students, registrations)` from core.js |

## Supervisor actions (each needs `token`)
| action | params | returns |
|---|---|---|
| `session` | | `{supervisor:{name, classroom, expected_students}, coSupervisors:[names], directory:{ "<id>": [name, assigned_classroom], ... }}`. The directory covers **all** students and is cached on the phone for offline checks. Also `started` (bool). `session` is allowed while registration is not started so the roster caches early; the page shows the not-started notice when `started` is false. |
| `register` | `items:[{id, method, client_ts, client_id}]` | `{results:[{client_id, id, status, duplicate, existing?}]}`. `status` comes from `decideRegistration`. `duplicate: true` means the ID was already registered and nothing was written; `existing` is that earlier registration. The batch is idempotent by `client_id`. |
| `classroomStatus` | | `{registrations[]}`: everything registered in this supervisor's classroom, from any co-supervisor or self-check-in. |
| `selfCode` | | `{code, classroom, expires_in}`. The supervisor page shows a QR for `baseUrl + "checkin.html?c=" + encodeURIComponent(classroom) + "&k=" + code` and refreshes it before it expires. |

## Public action
| action | params | returns |
|---|---|---|
| `selfRegister` | `classroom`, `code`, `id` | `{status, duplicate, assigned_classroom}`, where `assigned_classroom` is filled only when `status=wrong_room` so the student can be warned. It never returns names. |

## Self-check-in code
- `bucket = floor(now_ms / 60000)`.
- `code = first 10 hex chars of HMAC_SHA256(SELF_SECRET, classroom + "|" + bucket)`.
- The server accepts `bucket` and `bucket-1`.
- `SELF_SECRET` and `ADMIN_KEY` live in Script Properties.
