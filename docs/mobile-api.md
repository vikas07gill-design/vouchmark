# CareerChinta mobile API (v1)

The Android and iOS apps talk to the same server, database and rules as the website,
under `https://careerchinta.com/api/v1`. Every answer is JSON: `{ "ok": true, ... }` or
`{ "ok": false, "error": "message for the user" }` with an HTTP status (400, 401, 403, 404, 429, 500).

## Login (email code, no password)

1. `POST /api/v1/auth/code` with `{ "email": "name@gmail.com" }` sends a 6-digit code
   (or `{ "phone": "98xxxxxxxx" }` once SMS is set up; `GET /api/v1` says which are open).
   Limits: one code per 30 seconds, 5 per hour, each code works for 10 minutes and 5 tries.
2. `POST /api/v1/auth/verify` with `{ "email", "code", "side": "job" | "hire", "device": "Pixel 8" }`
   answers `{ token, expiresAt, isNew, role, id, view }`.
3. Send the token on every call: `Authorization: Bearer <token>`. Keep it in the phone's secure
   storage (Android Keystore / iOS Keychain). It lasts 30 days.
4. `POST /api/v1/auth/refresh` swaps it for a new 30-day token (call when the app opens).
   `POST /api/v1/auth/logout` ends it.

`isNew: true` means the email has no account yet: show the sign-up form and send
`POST /api/v1/actions/createCandidate` (job seeker) or `createCompany` (employer) with the same token.
The token then belongs to the new account.

The owner dashboard can't be used from the app: owner logins stay browser-only.

## Data

| Call | What it gives |
|---|---|
| `GET /api/v1` | API version, which logins are open, list of endpoints and actions (no login) |
| `GET /api/v1/me` | Everything this account may see (`view`), exactly what the website gets: profile, resume, jobs, applications (`hirings`), shortlist, payments, courses, live sessions, notices |
| `GET /api/v1/jobs?q=&city=` | Job seeker: open jobs with `applied` and `stage`. Employer: own job posts |
| `GET /api/v1/jobs/outside` | Jobs from other sites (Adzuna/Jooble) |
| `GET /api/v1/jobs/govt` | Government job notices (no login) |
| `GET /api/v1/public/resume/{code}` | A shared resume link, no contact details (no login) |

Privacy rules are the same as on the website: job seekers never get employer phone/email;
employers get a job seeker's contacts only while an unlock is open.

## Doing things

`POST /api/v1/actions/{name}` with `{ "args": [ ... ] }` runs one action with the same checks as the website
and answers `{ value, view }` (the fresh `view`, so the app can redraw). Examples:

| Action | args |
|---|---|
| `applyToJob` | `["<job id>"]` |
| `updateCandidate` | `["<my id>", { resume: {...}, skills: [...] }]` |
| `sendMessage` | see `src/lib/engine.ts` |
| `addRequirement` (employer posts a job) | `[{ role, city, skills, openings, ... }]` |

The full list of action names comes from `GET /api/v1`; their arguments are the `Actions` type in
`src/lib/engine.ts`. An optional `nonce` (6-16 lowercase letters/digits) can be sent; the server makes one otherwise.

## Paying

Paid actions (`buyPlan`, `unlock`, `enroll`, `acceptApplication`, ...) work like the website:
`POST /api/v1/pay/quote` (price with coupon and GST), `POST /api/v1/pay/start` (gives the UPI ID and a
reference code; open the UPI app with a `upi://pay?...` link), then `POST /api/v1/pay/utr` with the
UTR. Access opens once the owner's bank statement shows the money.

## Files

`PUT /api/v1/files/{id}` uploads a document (raw body, `content-type` PDF/JPG/PNG/WebP, max 3 MB),
`GET` opens it, `DELETE` removes it. `POST /api/v1/resume/parse` reads an old resume PDF to fill the builder.
