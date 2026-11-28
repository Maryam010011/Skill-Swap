# SkillSwap End-to-End QA Test Report

**Run date:** 2026-11-28  
**Target:** Local production build (`npm run build` + `npx next start -H 127.0.0.1 -p 3000`, `E2E_BASE_URL=http://127.0.0.1:3000`)  
**Browser:** Playwright Chromium (headless, `--use-fake-ui-for-media-stream`, `--use-fake-device-for-media-stream`)  
**Summary:** **19 passed**, **1 skipped** (Test 17 admin login flow skipped because `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` were not set; normal user 404 check on `/admin` ran and passed), **0 failed** (total runtime: `2.0m`).

---

## 1. Test Case Results

| # | Test Case | Result | Duration | Notes |
|---|-----------|--------|----------|-------|
| 1 | Landing page loads, styled with teal primary button (`rgb(10, 123, 121)`), counters visible, no console errors | **PASS** | 1.5s | Screenshot: `tests/e2e/screenshots/01-landing.png` |
| 2 | Public pages (`/browse`, `/how-it-works`, `/u/[username]`) load without login and leak no PII | **PASS** | 2.5s | Verified no phone, email, or `contact_note` in HTML |
| 3 | Signed-out protected routes (`/dashboard`, `/bookings`, `/credits`) redirect to `/login`; `/admin` returns 404 or redirects | **PASS** | 950ms | — |
| 4 | Teacher and Learner sign up, complete onboarding, reach `/dashboard` and see welcome credits; public profile hides private contact details | **PASS** | 13.5s | Screenshots: `05-teacher-dashboard.png`, `06-learner-dashboard.png` |
| 5 | Teacher creates an offering; it appears on `/browse` and Area, category, and search filters work | **PASS** | 6.7s | Screenshot: `07-browse-filtered.png` |
| 6 | Learner requests a booking; balance drops by `session_cost`; 0-balance learner cannot request (button disabled + error shown) | **PASS** | 14.7s | Verified via UI + DB `get_balance` RPC |
| 7 | Teacher sees request (badge updates live without refresh) and accepts; Learner sees Accepted | **PASS** | 4.9s | Screenshots: `09-teacher-bookings-accepted.png`, `10-learner-bookings-accepted.png` |
| 8 | Decline and cancel paths refund the learner exactly once | **PASS** | 13.1s | Verified `credit_ledger` `refund` row count = 1 for both |
| 9 | Session room chat works live in both directions without reload and renders HTML (`<img src=x onerror=...>`) as plain text | **PASS** | 5.3s | `window.__xss` remained `undefined`; delivered live via Realtime |
| 10 | Third user cannot open the session room (`Access not allowed`) and cannot read its messages | **PASS** | 1.0s | Screenshot: `12-session-not-allowed.png` |
| 11 | Join video call opens Jitsi URL, custom meeting link validation & fallback work, and Jitsi prejoin tested | **PASS** | 17.6s | Rejected `http://` & non-allowlisted domain; saved `meet.google.com` link & reverted; **Jitsi result:** `Prejoin screen loaded on meet.jit.si without immediate login wall.` (`13-jitsi-check.png`) |
| 12 | Both confirm completion; teacher gains `+1` credit, learner unchanged, idempotent on reload | **PASS** | 7.3s | Verified `/credits` ledger entry (`14-teacher-credits.png`) |
| 13 | Both leave a rating; shows on teacher public profile (`5`, `(1 review)`); duplicate review rejected | **PASS** | 5.9s | Duplicate insert rejected by DB/RLS |
| 14 | Learner cannot read another user's `credit_ledger`, `bookings`, `messages`, or `profile_private` rows | **PASS** | 1.5s | Verified via anon Supabase client |
| 15 | Learner cannot insert into `credit_ledger`, update `bookings.status` directly, or set `profiles.role = 'admin'` | **PASS** | 921ms | All 3 mutations rejected by RLS |
| 16 | Banned user cannot log in | **PASS** | 3.8s | Redirected away / blocked from `/dashboard` |
| 17 | Normal user gets `404` on `/admin`; Admin can open admin pages and adjust credits | **SKIPPED** (partial) | — | Normal user `404` on `/admin` verified; admin login steps skipped (`E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` not set) |
| 18 | Measure navigation times for `/browse`, `/dashboard`, `/bookings`, and `/session/[bookingId]` | **PASS** | 4.8s | All 4 routes loaded under 2,000 ms (see timings below) |
| 19 | Phone viewport (`390x844`) has no horizontal overflow on landing, browse, dashboard, bookings, and session room | **PASS** | 8.1s | All 5 routes `scrollWidth - innerWidth <= 1` (`mobile-*.png`) |
| 20 | Zero uncaught `pageerror` exceptions or `5xx` server errors across all tests | **PASS** | 4ms | `pageErrors: []`, `serverErrors: []` |

---

## 2. Bugs Found & Fixed

1. **Offering creation failed silently due to missing `teacher_id` (`src/components/offerings/offering-form.tsx`)**
   - **Root cause:** Inserting into `offerings` omitted `teacher_id`, violating the RLS policy requiring `teacher_id = auth.uid()`.
   - **Fix:** Retrieved the authenticated user via `supabase.auth.getUser()` and included `teacher_id: user.id` on insert.

2. **Duplicate Supabase Realtime channel registration in Session Room (`src/components/session/session-chat.tsx`)**
   - **Root cause:** `SessionRoomView` mounts `SessionChat` twice (mobile `md:hidden` and desktop `hidden md:grid`). Both instances subscribed to the identical static channel name `session-messages-${bookingId}`, causing `"cannot add postgres_changes callbacks after subscribe()"` errors.
   - **Fix:** Appended a random suffix to the channel ID (`session-messages-${bookingId}-${random}`) so each mounted instance registers cleanly.

3. **E2E selector & timing issues resolved in `tests/e2e/skillswap.spec.ts`**
   - Updated `AreaSelect` interaction to open the custom listbox (`All areas`), type into `Search area...`, and click `[role='listbox'] button`.
   - Updated session room locators (`SessionChat`, `SessionControls`, rating form, custom URL input/buttons) to filter by `{ visible: true }` because both mobile and desktop trees render in the DOM simultaneously.
   - Updated Test 13 public profile check to assert the aggregated rating and review count (`5` and `(1 review)` from `v_profile_rating`) rendered by `/u/[username]`.
   - Updated Tests 16 & 17 login submit selector to `getByRole("button", { name: /^sign in$/i })` to avoid matching the navbar `Login` button.

---

## 3. Route Navigation Timings (Production Build)

Measured in Test 18 (`waitUntil: "load"` on `http://127.0.0.1:3000`):

| Route | Load Time | Status (< 2000 ms?) |
|-------|-----------|---------------------|
| `/browse` | **1,627 ms** | Pass |
| `/dashboard` | **1,160 ms** | Pass |
| `/bookings` | **955 ms** | Pass |
| `/session/[bookingId]` | **1,016 ms** | Pass |

No routes exceeded the 2,000 ms threshold.

---

## 4. Console Errors, Page Errors & Network Requests

- **Uncaught page errors (`pageerror`):** `0`
- **5xx server responses:** `0`
- **Console errors (`console.error`):** `1`
  - `[learner] Failed to load resource: the server responded with a status of 404 (Not Found)` — expected and intentional from Test 17 when the non-admin learner navigated to `/admin` and received HTTP 404.
- **Aborted requests (`requestfailed`):** 13 `net::ERR_ABORTED` entries on Next.js `?_rsc=...` prefetch requests when Playwright navigated away before background prefetch completed (normal browser navigation cancellation).

---

## 5. Build, Lint & Typecheck Verification

After the final code and test edits:
- `npm run lint`: **Passed** (0 errors)
- `npx tsc --noEmit`: **Passed** (0 errors)
- `npm run build`: **Passed** (`Compiled successfully in 7.2s`, `Running TypeScript ... Finished TypeScript in 4.8s`, 21 static pages generated)
- `npm run cleanup-e2e`: **Passed** (`Cleaned up 39/39 E2E test users.`)

---

## 6. Could Not Be Tested Automatically

- **Real audio and video call quality:** Chromium ran with `--use-fake-ui-for-media-stream` and `--use-fake-device-for-media-stream`; actual microphone/camera hardware capture, echo cancellation, and WebRTC media quality between two remote peers cannot be verified automatically.
- **Jitsi mobile / phone app behavior:** Only the desktop Chromium web prejoin screen on `meet.jit.si` was tested; native iOS/Android Jitsi Meet app handoffs and mobile browser WebRTC permissions were not tested.
- **Email delivery:** Supabase email confirmation is disabled in this environment, and real SMTP delivery/inbox rendering (signup confirmation, notifications, password reset emails) was not tested.
- **Real-user network conditions:** Tests ran locally against `127.0.0.1:3000` with broadband connectivity to Supabase; high latency, packet loss, offline transitions, and cellular throttling were not simulated.
- **Admin UI flows (Test 17 admin portion):** Skipped because `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` environment variables were not provided.
