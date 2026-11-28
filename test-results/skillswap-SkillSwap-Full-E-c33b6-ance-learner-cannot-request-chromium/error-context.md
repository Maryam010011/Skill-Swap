# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: skillswap.spec.ts >> SkillSwap Full E2E QA Suite >> 6. Learner requests a booking; balance drops by session_cost; 0-balance learner cannot request
- Location: tests\e2e\skillswap.spec.ts:241:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/don't have enough credits/i)
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/don't have enough credits/i) with timeout 10000ms
  - waiting for getByText(/don't have enough credits/i)

```

```yaml
- region "Notifications alt+T"
- dialog "Request a session":
  - heading "Request a session" [level=2]
  - paragraph: E2E Python Session 1795879918943 · 60 minutes
  - text: Your balance 1 credits Session cost −1 credit Balance after hold 0 credits Date
  - textbox "Date"
  - text: Time (your local time)
  - textbox "Time (your local time)": 10:00
  - paragraph: Stored as UTC. Coordinate with the teacher directly after acceptance.
  - button "Request for 1 credit"
  - button "Close"
```

# Test source

```ts
  190 | 
  191 |     // Verify private contact details do not appear on public profile
  192 |     await learnerPage.goto(`/u/${TEACHER.username}`);
  193 |     const teacherProfileHtml = await learnerPage.content();
  194 |     expect(teacherProfileHtml).not.toContain(TEACHER.email);
  195 |     expect(teacherProfileHtml).not.toContain(TEACHER.phone);
  196 |     expect(teacherProfileHtml).not.toContain(TEACHER.contactNote);
  197 |   });
  198 | 
  199 |   // B. Offering, booking and credits
  200 |   test("5. Teacher creates an offering; it appears on /browse and Area, category, and search filters work", async () => {
  201 |     await teacherPage.goto("/offerings/new");
  202 | 
  203 |     // Select skill (Base UI Select)
  204 |     await teacherPage.getByRole("combobox").first().click();
  205 |     await teacherPage.getByRole("option", { name: TEACHER.teachSkillName }).first().click();
  206 | 
  207 |     await teacherPage.getByLabel("Title").fill(TEACHER.offeringTitle);
  208 |     await teacherPage.getByLabel(/description/i).fill("Hands-on Python basics for beginners.");
  209 |     await teacherPage.getByRole("button", { name: /create offering|publish/i }).click();
  210 |     await expect(teacherPage).toHaveURL(/\/dashboard/, { timeout: 25_000 });
  211 | 
  212 |     // Learner searches on /browse
  213 |     await learnerPage.goto("/browse");
  214 |     await learnerPage.getByPlaceholder(/search/i).fill(TEACHER.offeringTitle);
  215 |     await learnerPage.waitForTimeout(600);
  216 | 
  217 |     // Filter by Area (F-8) via AreaSelect button with text "All areas"
  218 |     const areaBtn = learnerPage.getByRole("button", { name: /all areas/i });
  219 |     if ((await areaBtn.count()) > 0) {
  220 |       await areaBtn.click();
  221 |       const searchBox = learnerPage.getByPlaceholder(/search area/i);
  222 |       if ((await searchBox.count()) > 0) {
  223 |         await searchBox.fill(TEACHER.areaSearch);
  224 |         await learnerPage.waitForTimeout(300);
  225 |       }
  226 |       const option = learnerPage.locator("[role='listbox'] button").filter({ hasText: new RegExp(`^\\s*${TEACHER.areaSearch}\\s*$`, "i") }).first();
  227 |       if ((await option.count()) > 0) {
  228 |         await option.click();
  229 |         await learnerPage.waitForTimeout(600);
  230 |       }
  231 |     }
  232 | 
  233 |     const offeringLink = learnerPage.locator("a", { hasText: TEACHER.offeringTitle }).first();
  234 |     await expect(offeringLink).toBeVisible({ timeout: 15_000 });
  235 |     const href = await offeringLink.getAttribute("href");
  236 |     expect(href).toMatch(/\/offerings\//);
  237 |     offeringId = href!.split("/offerings/")[1];
  238 |     await saveShot(learnerPage, "07-browse-filtered");
  239 |   });
  240 | 
  241 |   test("6. Learner requests a booking; balance drops by session_cost; 0-balance learner cannot request", async () => {
  242 |     const svc = getServiceSupabase();
  243 |     const { data: users } = await svc.auth.admin.listUsers({ page: 1, perPage: 1000 });
  244 |     teacherUserId = users.users.find((u) => u.email === TEACHER.email)!.id;
  245 |     learnerUserId = users.users.find((u) => u.email === LEARNER.email)!.id;
  246 |     const { data: balBefore } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
  247 | 
  248 |     await learnerPage.goto(`/offerings/${offeringId}`);
  249 |     await saveShot(learnerPage, "08-offering-detail");
  250 | 
  251 |     await learnerPage.getByRole("button", { name: /request a session/i }).click();
  252 |     const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
  253 |       .toISOString()
  254 |       .slice(0, 10);
  255 |     await learnerPage.locator('input[type="date"]').fill(tomorrow);
  256 |     await learnerPage.locator('input[type="time"]').fill("14:00");
  257 |     await learnerPage.getByRole("button", { name: /request for/i }).click();
  258 |     await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });
  259 | 
  260 |     const { data: bRow } = await svc
  261 |       .from("bookings")
  262 |       .select("id, credits")
  263 |       .eq("offering_id", offeringId)
  264 |       .eq("learner_id", learnerUserId)
  265 |       .order("created_at", { ascending: false })
  266 |       .limit(1)
  267 |       .single();
  268 |     primaryBookingId = bRow!.id;
  269 | 
  270 |     // Verify learner balance dropped by session_cost
  271 |     const { data: bal } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
  272 |     expect(bal).toBe((balBefore as number) - (bRow!.credits as number));
  273 | 
  274 |     // Test 0-balance user cannot request: create a 0-balance scenario by adjusting thirdUser or draining temporarily?
  275 |     // Even cleaner: sign up THIRD_USER, set their balance to 0 via credit_ledger debit, then check Request button is disabled in dialog
  276 |     await signUpAndOnboard(thirdPage, THIRD_USER);
  277 |     const { data: u3List } = await svc.auth.admin.listUsers({ page: 1, perPage: 1000 });
  278 |     const thirdId = u3List.users.find((u) => u.email === THIRD_USER.email)!.id;
  279 |     const { data: bal3 } = await svc.rpc("get_balance", { p_user_id: thirdId });
  280 |     if (typeof bal3 === "number" && bal3 > 0) {
  281 |       await svc.from("credit_ledger").insert({
  282 |         user_id: thirdId,
  283 |         amount: -bal3,
  284 |         type: "admin_adjust",
  285 |         note: "E2E zero balance check",
  286 |       });
  287 |     }
  288 |     await thirdPage.goto(`/offerings/${offeringId}`);
  289 |     await thirdPage.getByRole("button", { name: /request a session/i }).click();
> 290 |     await expect(thirdPage.getByText(/don't have enough credits/i)).toBeVisible({ timeout: 10_000 });
      |                                                                     ^ Error: expect(locator).toBeVisible() failed
  291 |     await expect(thirdPage.getByRole("button", { name: /request for/i })).toBeDisabled();
  292 |     // Close dialog
  293 |     await thirdPage.keyboard.press("Escape");
  294 |   });
  295 | 
  296 |   test("7. Teacher sees request (badge updates live without refresh) and accepts; Learner sees Accepted live", async () => {
  297 |     // Teacher opens /dashboard first (badge on Bookings in Navbar)
  298 |     await teacherPage.goto("/dashboard");
  299 |     await expect(teacherPage.locator('a[href="/bookings"]', { hasText: /1/ }).first()).toBeVisible({
  300 |       timeout: 10_000,
  301 |     });
  302 | 
  303 |     // Learner opens /bookings and watches
  304 |     await learnerPage.goto("/bookings");
  305 |     await expect(learnerPage.getByText("requested").first()).toBeVisible();
  306 | 
  307 |     // Teacher opens /bookings -> As teacher tab -> Accept
  308 |     await teacherPage.goto("/bookings");
  309 |     await teacherPage.getByRole("tab", { name: /as teacher/i }).click();
  310 |     await teacherPage.getByRole("button", { name: /^accept$/i }).first().click();
  311 | 
  312 |     await expect(teacherPage.getByText(/accepted/i).first()).toBeVisible({ timeout: 10_000 });
  313 |     await saveShot(teacherPage, "09-teacher-bookings-accepted");
  314 | 
  315 |     // Learner reloads or receives Realtime router.refresh()
  316 |     await learnerPage.reload();
  317 |     await expect(learnerPage.getByRole("button", { name: /open session room/i }).first()).toBeVisible({
  318 |       timeout: 10_000,
  319 |     });
  320 |     await saveShot(learnerPage, "10-learner-bookings-accepted");
  321 |   });
  322 | 
  323 |   test("8. Decline and cancel paths refund the learner exactly once", async () => {
  324 |     const svc = getServiceSupabase();
  325 |     const { data: balBefore } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
  326 |     expect(balBefore).toBeGreaterThanOrEqual(1);
  327 | 
  328 |     // 1) Request second booking -> Teacher declines -> balance returns to balBefore
  329 |     await learnerPage.goto(`/offerings/${offeringId}`);
  330 |     await learnerPage.getByRole("button", { name: /request a session/i }).click();
  331 |     const d2 = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  332 |     await learnerPage.locator('input[type="date"]').fill(d2);
  333 |     await learnerPage.locator('input[type="time"]').fill("15:00");
  334 |     await learnerPage.getByRole("button", { name: /request for/i }).click();
  335 |     await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });
  336 | 
  337 |     const { data: b2 } = await svc
  338 |       .from("bookings")
  339 |       .select("id")
  340 |       .eq("offering_id", offeringId)
  341 |       .eq("learner_id", learnerUserId)
  342 |       .eq("status", "requested")
  343 |       .order("created_at", { ascending: false })
  344 |       .limit(1)
  345 |       .single();
  346 |     declineBookingId = b2!.id;
  347 | 
  348 |     await teacherPage.goto("/bookings");
  349 |     await teacherPage.getByRole("tab", { name: /as teacher/i }).click();
  350 |     await teacherPage.getByRole("button", { name: /^decline$/i }).first().click();
  351 |     await teacherPage.waitForTimeout(1500);
  352 | 
  353 |     const { data: balAfterDecline } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
  354 |     expect(balAfterDecline).toBe(balBefore);
  355 |     const { count: declineRefunds } = await svc
  356 |       .from("credit_ledger")
  357 |       .select("id", { count: "exact", head: true })
  358 |       .eq("booking_id", declineBookingId)
  359 |       .eq("type", "refund");
  360 |     expect(declineRefunds).toBe(1);
  361 | 
  362 |     // 2) Request third booking -> Learner cancels -> balance returns to balBefore
  363 |     await learnerPage.goto(`/offerings/${offeringId}`);
  364 |     await learnerPage.getByRole("button", { name: /request a session/i }).click();
  365 |     const d3 = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  366 |     await learnerPage.locator('input[type="date"]').fill(d3);
  367 |     await learnerPage.locator('input[type="time"]').fill("16:00");
  368 |     await learnerPage.getByRole("button", { name: /request for/i }).click();
  369 |     await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });
  370 | 
  371 |     const { data: b3 } = await svc
  372 |       .from("bookings")
  373 |       .select("id")
  374 |       .eq("offering_id", offeringId)
  375 |       .eq("learner_id", learnerUserId)
  376 |       .eq("status", "requested")
  377 |       .order("created_at", { ascending: false })
  378 |       .limit(1)
  379 |       .single();
  380 |     cancelBookingId = b3!.id;
  381 | 
  382 |     await learnerPage.getByRole("button", { name: /^cancel$/i }).first().click();
  383 |     await learnerPage.getByRole("button", { name: /yes, cancel/i }).click();
  384 |     await learnerPage.waitForTimeout(1500);
  385 | 
  386 |     const { data: balAfterCancel } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
  387 |     expect(balAfterCancel).toBe(balBefore);
  388 |     const { count: cancelRefunds } = await svc
  389 |       .from("credit_ledger")
  390 |       .select("id", { count: "exact", head: true })
```