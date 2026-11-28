# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: skillswap.spec.ts >> SkillSwap Full E2E QA Suite >> 9. Session room chat works live in both directions without reload and renders HTML as plain text
- Location: tests\e2e\skillswap.spec.ts:397:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/join video call/i).first()
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/join video call/i).first() with timeout 15000ms
  - waiting for getByText(/join video call/i).first()

```

```yaml
- banner:
  - link "SkillSwap":
    - /url: /
  - navigation "Main navigation":
    - link "Browse":
      - /url: /browse
    - link "How it works":
      - /url: /how-it-works
  - link "Login":
    - /url: /login
    - button "Login"
  - link "Sign up":
    - /url: /signup
    - button "Sign up"
- main:
  - text: Welcome back Sign in to your SkillSwap account. Email
  - textbox "Email":
    - /placeholder: you@example.com
  - text: Password
  - textbox "Password":
    - /placeholder: ••••••••
  - button "Sign in"
  - paragraph:
    - text: New to SkillSwap?
    - link "Create an account":
      - /url: /signup
- contentinfo:
  - text: SkillSwap
  - paragraph: A student-led time bank for skills. Free, calm, and community-powered.
  - link "Browse skills":
    - /url: /browse
  - link "How it works":
    - /url: /how-it-works
  - link "Join SkillSwap":
    - /url: /signup
- region "Notifications alt+T"
- alert
```

# Test source

```ts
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
  391 |       .eq("booking_id", cancelBookingId)
  392 |       .eq("type", "refund");
  393 |     expect(cancelRefunds).toBe(1);
  394 |   });
  395 | 
  396 |   // C. Session room
  397 |   test("9. Session room chat works live in both directions without reload and renders HTML as plain text", async () => {
  398 |     await teacherPage.goto(`/session/${primaryBookingId}`);
  399 |     await learnerPage.goto(`/session/${primaryBookingId}`);
  400 | 
> 401 |     await expect(teacherPage.getByText(/join video call/i).first()).toBeVisible();
      |                                                                     ^ Error: expect(locator).toBeVisible() failed
  402 |     await expect(learnerPage.getByText(/join video call/i).first()).toBeVisible();
  403 |     await saveShot(teacherPage, "11-session-room-teacher");
  404 | 
  405 |     // Both pages render mobile + desktop chat textareas; filter to visible one (desktop layout at 1280px viewport)
  406 |     const xssPayload = `<img src=x onerror="window.__xss=1"> Hello from teacher`;
  407 |     const teacherInput = teacherPage.getByPlaceholder(/type a message/i).filter({ visible: true });
  408 |     await teacherInput.fill(xssPayload);
  409 |     await teacherInput.press("Enter");
  410 | 
  411 |     // Learner receives WITHOUT reload within 8 seconds (Realtime)
  412 |     await expect(learnerPage.getByText(xssPayload, { exact: false }).first()).toBeVisible({ timeout: 8000 });
  413 |     const xssFlag = await learnerPage.evaluate(() => (window as unknown as { __xss?: number }).__xss);
  414 |     expect(xssFlag).toBeUndefined();
  415 | 
  416 |     // Reverse: Learner sends message, Teacher receives WITHOUT reload within 8 seconds
  417 |     const learnerMsg = `Salam teacher! Ready to learn ${RUN_TS}`;
  418 |     const learnerInput = learnerPage.getByPlaceholder(/type a message/i).filter({ visible: true });
  419 |     await learnerInput.fill(learnerMsg);
  420 |     await learnerInput.press("Enter");
  421 | 
  422 |     await expect(teacherPage.getByText(learnerMsg, { exact: false }).first()).toBeVisible({ timeout: 8000 });
  423 |   });
  424 | 
  425 |   test("10. Third user cannot open the session room and cannot read its messages", async () => {
  426 |     await thirdPage.goto(`/session/${primaryBookingId}`);
  427 |     await expect(thirdPage.getByText(/access not allowed/i)).toBeVisible();
  428 |     await expect(thirdPage.getByText(`Ready to learn ${RUN_TS}`)).not.toBeVisible();
  429 |     await saveShot(thirdPage, "12-session-not-allowed");
  430 |   });
  431 | 
  432 |   test("11. Join video call opens Jitsi URL, custom meeting link validation & fallback work, and Jitsi prejoin tested", async () => {
  433 |     // Check default Jitsi href (learner page still on session after test 9)
  434 |     await learnerPage.reload();
  435 |     await teacherPage.reload();
  436 |     const joinLink = learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true });
  437 |     const defaultHref = await joinLink.getAttribute("href");
  438 |     expect(defaultHref).toMatch(/^https:\/\/meet\.jit\.si\/.+/);
  439 | 
  440 |     // Test invalid custom URL rejected
  441 |     // Both mobile+desktop forms render; filter to visible one (desktop at 1280px viewport)
  442 |     const customInput = teacherPage.locator("#custom-meeting-url").filter({ visible: true });
  443 |     await customInput.fill("http://meet.google.com/abc-defg-hij");
  444 |     await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
  445 |     await expect(teacherPage.getByText(/must start with https:\/\//i).first()).toBeVisible({ timeout: 5000 });
  446 | 
  447 |     await customInput.fill("https://evil.example.com/room");
  448 |     await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
  449 |     await expect(teacherPage.getByText(/only meet\.google\.com, zoom\.us, or meet\.jit\.si/i).first()).toBeVisible({ timeout: 5000 });
  450 | 
  451 |     // Save valid Google Meet link
  452 |     const validMeetUrl = "https://meet.google.com/abc-defg-hij";
  453 |     await customInput.fill(validMeetUrl);
  454 |     await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
  455 |     await teacherPage.waitForTimeout(2000);
  456 | 
  457 |     // Learner reloads to pick up the custom meeting_url (Realtime or router.refresh)
  458 |     await learnerPage.reload();
  459 |     await expect(learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true })).toHaveAttribute(
  460 |       "href",
  461 |       validMeetUrl,
  462 |       { timeout: 10_000 }
  463 |     );
  464 | 
  465 |     // Revert back to Jitsi so we can test Jitsi URL
  466 |     await teacherPage.locator("button", { hasText: /use jitsi instead/i }).filter({ visible: true }).click();
  467 |     await teacherPage.waitForTimeout(2000);
  468 |     await learnerPage.reload();
  469 |     await expect(learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true })).toHaveAttribute(
  470 |       "href",
  471 |       defaultHref!,
  472 |       { timeout: 10_000 }
  473 |     );
  474 | 
  475 |     // Open the Jitsi URL in both contexts with fake media flags and observe honestly
  476 |     try {
  477 |       const jitsiTeacher = await teacherCtx.newPage();
  478 |       const jitsiLearner = await learnerCtx.newPage();
  479 |       await Promise.all([
  480 |         jitsiTeacher.goto(defaultHref!, { timeout: 25_000 }),
  481 |         jitsiLearner.goto(defaultHref!, { timeout: 25_000 }),
  482 |       ]);
  483 |       await jitsiTeacher.waitForTimeout(5000);
  484 |       const bodyText = (await jitsiTeacher.locator("body").innerText()).toLowerCase();
  485 |       if (bodyText.includes("log-in") || bodyText.includes("login") || bodyText.includes("moderator")) {
  486 |         jitsiReport = "Prejoin/page loaded on meet.jit.si, and asked for moderator/login (expected on public Jitsi).";
  487 |       } else if (bodyText.includes("join meeting") || bodyText.includes("enter your name")) {
  488 |         jitsiReport = "Prejoin screen loaded on meet.jit.si without immediate login wall.";
  489 |       } else {
  490 |         jitsiReport = `Loaded meet.jit.si (${jitsiTeacher.url()}); body snippet: ${bodyText.slice(0, 120).replace(/\s+/g, " ")}`;
  491 |       }
  492 |       await jitsiTeacher.screenshot({
  493 |         path: path.resolve(process.cwd(), "tests/e2e/screenshots/13-jitsi-check.png"),
  494 |       });
  495 |       await jitsiTeacher.close();
  496 |       await jitsiLearner.close();
  497 |     } catch (err) {
  498 |       jitsiReport = `Failed to load meet.jit.si: ${err instanceof Error ? err.message : String(err)}`;
  499 |     }
  500 |   });
  501 | 
```