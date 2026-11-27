# Ummeed Parent Community (caregiver app)

The app parents and guardians use: community feed, posts, notifications and **My Child**
(session reports, goals, fees, reports). It is separate from the staff app (`../Ummed`) and is
deployed on its own subdomain. Both apps use the same backend API.

## Run it

```bash
npm install
cp .env.example .env   # then set API_PROXY_TARGET
npm run dev            # http://localhost:5174
npm run build          # output in dist/
```

**Demo sign-in (dev builds only):** mobile `98220 30303`, code `1234`. Nothing is sent to the API.
The demo session is in memory only, so a full page reload signs you out.

## Sign-in

Parents have no email or password. They sign in with the mobile number the centre saved on the
guardian, and a 4-digit code sent by SMS:

1. `POST /api/auth/otp/send` `{ mobile }`. The answer is the same for every number, so the app never says whether an account exists.
2. `POST /api/auth/otp/verify` `{ mobile, otp }` returns the session (role `Caregiver`).
3. After a page reload, the session comes back from the HttpOnly refresh cookie (`POST /api/auth/login` with no body).

A Branch Admin creates the parent account in the staff app (`POST /api/guardians/{id}/portal-account`).
Code length is `OTP_LENGTH` in `src/shared/api/authApi.js` (backend setting `CaregiverAuth:Otp:Length`).

## Deploy

- Serve `dist/` as a single-page app: every unknown path must return `index.html` (e.g. `/feed/p1`, `/my-child`).
- `.env.production`: `VITE_API_BASE_URL` = the API address. Optional `VITE_STAFF_APP_URL` shows a "Staff sign in" link on the login page.
- The API must allow this subdomain in CORS (with credentials). Its refresh cookie must reach this subdomain.
  That works when both are on the same site (for example `parents.example.org` and `api.example.org`).

## How the pages get their data

Pages only call `src/shared/api/dataService.js`. It sends each call to one of two sources and
maps the answer into the shapes the pages use:

| Signed in as | Source | File |
|---|---|---|
| A parent (real session) | The `/api/caregiver/*` endpoints | `src/shared/api/caregiverApi.js` |
| The dev demo parent | Mock data, answered in the same JSON shapes | `src/shared/api/demoApi.js` (+ `*MockData.js`) |

`caregiverApi.js` has one function per request in the Bruno collection "11. Caregiver Portal":

| Group | Endpoints |
|---|---|
| My Child | C1 children, C2 session reports (paged, `?therapy=`), C3 coming up, C4 goals, C5 fees (`?year=`), C6 shared reports, C7 report PDF |
| Feed | F1 feed (`?category=&topic=&q=`, paged), F2 sidebar, F3 post, F4 `POST` reaction (201; 409 `ALREADY_SET` counts as done), F5 `DELETE` reaction (204; 404 counts as done) |
| Notifications | N1 list (`?filter=`, paged), N2 unread count (nav badge), N3 mark read, N4 mark all read |
| Comments | K1 list, K2 add, K3 `POST` like, K4 `DELETE` like. While the API's comments switch is off it answers 404, and the comments section hides itself. |

Details worth knowing:

- Filtering and paging happen on the server (feed, session reports, notifications), with "Show more" loading the next page.
- Server-computed fields are used as is: the child's `glance` and `counts` (feed cards, tab counts), `monthSummary`, fee `Overdue`, `due` and `yearTotals`, goal `summary`.
- A goal with no `trend` shows no label (decision D3), instead of a guessed "On track".
- Notification links from the API start with `/caregiver/...`; `appPath()` in `dataService.js` strips that prefix, since this app's pages are at the root (`/feed`, `/my-child`).
- The children list (C1) is cached in `src/shared/store/childrenStore.js` and refreshed whenever a page that uses it opens.
- Async state lives in two hooks: `src/shared/hooks/useAsync.js` (one request) and `usePagedList.js` (paged lists).
