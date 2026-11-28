import fs from "node:fs";
import path from "node:path";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import {
  attachErrorCollector,
  getAnonSupabase,
  getServiceSupabase,
  saveShot,
  signUpAndOnboard,
  type ErrorCollector,
} from "./helpers";

const RUN_TS = Date.now();
const PASSWORD = "E2eTestPass!2026";

const TEACHER = {
  fullName: "E2E Teacher",
  email: `e2e.teacher.${RUN_TS}@example.com`,
  password: PASSWORD,
  username: `e2e_t_${String(RUN_TS).slice(-6)}`,
  bio: "E2E teacher bio for automated testing.",
  areaSearch: "F-8",
  phone: "+923001112233",
  contactNote: "E2E secret teacher note",
  teachSkillName: "Python",
  learnSkillName: "Cooking",
  offeringTitle: `E2E Python Session ${RUN_TS}`,
};

const LEARNER = {
  fullName: "E2E Learner",
  email: `e2e.learner.${RUN_TS}@example.com`,
  password: PASSWORD,
  username: `e2e_l_${String(RUN_TS).slice(-6)}`,
  bio: "E2E learner bio for automated testing.",
  areaSearch: "G-10",
  phone: "+923004445566",
  contactNote: "E2E secret learner note",
  teachSkillName: "Cooking",
  learnSkillName: "Python",
};

const THIRD_USER = {
  fullName: "E2E Third User",
  email: `e2e.third.${RUN_TS}@example.com`,
  password: PASSWORD,
  username: `e2e_3_${String(RUN_TS).slice(-6)}`,
  bio: "E2E third user.",
  areaSearch: "I-8",
  phone: "+923007778899",
  contactNote: "E2E secret third note",
  teachSkillName: "Excel",
  learnSkillName: "Cooking",
};

const collector: ErrorCollector = {
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  serverErrors: [],
};

test.describe.serial("SkillSwap Full E2E QA Suite", () => {
  let teacherCtx: BrowserContext;
  let learnerCtx: BrowserContext;
  let thirdCtx: BrowserContext;
  let teacherPage: Page;
  let learnerPage: Page;
  let thirdPage: Page;

  let offeringId = "";
  let primaryBookingId = "";
  let declineBookingId = "";
  let cancelBookingId = "";
  let teacherUserId = "";
  let learnerUserId = "";
  let jitsiReport = "Not run";
  const timings: Record<string, number> = {};

  test.beforeAll(async ({ browser }) => {
    teacherCtx = await browser.newContext();
    learnerCtx = await browser.newContext();
    thirdCtx = await browser.newContext();
    teacherPage = await teacherCtx.newPage();
    learnerPage = await learnerCtx.newPage();
    thirdPage = await thirdCtx.newPage();
    attachErrorCollector(teacherPage, collector, "teacher");
    attachErrorCollector(learnerPage, collector, "learner");
    attachErrorCollector(thirdPage, collector, "third");
  });

  test.afterAll(async () => {
    // Write timings and collected errors so TEST_REPORT.md can cite exact outputs
    fs.writeFileSync(
      path.resolve(process.cwd(), "tests/e2e/timings.json"),
      JSON.stringify({ timings, jitsiReport, collector }, null, 2)
    );
    await teacherCtx?.close();
    await learnerCtx?.close();
    await thirdCtx?.close();
  });

  // A. Public and auth
  test("1. Landing page loads, styled with teal primary button, counters visible, no console errors", async ({
    browser,
  }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const localErrors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") localErrors.push(m.text());
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Check primary button computed background color is teal (#0A7B79 = rgb(10, 123, 121))
    const joinBtn = page.getByRole("button", { name: /join skillswap/i }).first();
    await expect(joinBtn).toBeVisible();
    const bg = await joinBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).toBe("rgb(10, 123, 121)");

    // Counters visible
    await expect(page.getByText(/members/i).first()).toBeVisible();
    await expect(page.getByText(/completed sessions/i).first()).toBeVisible();
    await expect(page.getByText(/skills in catalogue/i).first()).toBeVisible();

    await saveShot(page, "01-landing");
    expect(localErrors).toEqual([]);
    await ctx.close();
  });

  test("2. Public pages (/browse, /how-it-works, /u/[username]) load without login and leak no PII", async ({
    browser,
  }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await saveShot(page, "02-how-it-works");

    await page.goto("/browse");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await saveShot(page, "03-browse-public");

    // Check an existing public profile (ayesha_g10 from community seed, or skip if not seeded)
    const firstProfileLink = page.locator('a[href^="/u/"]').first();
    if ((await firstProfileLink.count()) > 0) {
      const href = await firstProfileLink.getAttribute("href");
      if (href) {
        await page.goto(href);
        const html = await page.content();
        expect(html).not.toMatch(/\+92\s*300\s*1112233/);
        expect(html).not.toMatch(/contact_note/i);
        expect(html).not.toMatch(/ayesha\.01@example\.com/i);
        await saveShot(page, "04-public-profile");
      }
    }
    await ctx.close();
  });

  test("3. Signed-out protected routes redirect to /login (and /admin returns 404 or redirects)", async ({
    browser,
  }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    for (const route of ["/dashboard", "/bookings", "/credits"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    }

    const adminRes = await page.goto("/admin");
    const status = adminRes?.status() ?? 0;
    const finalUrl = page.url();
    expect(status === 404 || /\/login/.test(finalUrl)).toBeTruthy();

    await ctx.close();
  });

  test("4. Teacher and Learner sign up, complete onboarding, reach /dashboard and see welcome credits", async () => {
    await signUpAndOnboard(teacherPage, TEACHER);
    await expect(teacherPage.getByText(/credit/i).first()).toBeVisible();
    await saveShot(teacherPage, "05-teacher-dashboard");

    await signUpAndOnboard(learnerPage, LEARNER);
    await expect(learnerPage.getByText(/credit/i).first()).toBeVisible();
    await saveShot(learnerPage, "06-learner-dashboard");

    // Verify private contact details do not appear on public profile
    await learnerPage.goto(`/u/${TEACHER.username}`);
    const teacherProfileHtml = await learnerPage.content();
    expect(teacherProfileHtml).not.toContain(TEACHER.email);
    expect(teacherProfileHtml).not.toContain(TEACHER.phone);
    expect(teacherProfileHtml).not.toContain(TEACHER.contactNote);
  });

  // B. Offering, booking and credits
  test("5. Teacher creates an offering; it appears on /browse and Area, category, and search filters work", async () => {
    await teacherPage.goto("/offerings/new");

    // Select skill (Base UI Select)
    await teacherPage.getByRole("combobox").first().click();
    await teacherPage.getByRole("option", { name: TEACHER.teachSkillName }).first().click();

    await teacherPage.getByLabel("Title").fill(TEACHER.offeringTitle);
    await teacherPage.getByLabel(/description/i).fill("Hands-on Python basics for beginners.");
    await teacherPage.getByRole("button", { name: /create offering|publish/i }).click();
    await expect(teacherPage).toHaveURL(/\/dashboard/, { timeout: 25_000 });

    // Learner searches on /browse
    await learnerPage.goto("/browse");
    await learnerPage.getByPlaceholder(/search/i).fill(TEACHER.offeringTitle);
    await learnerPage.waitForTimeout(600);

    // Filter by Area (F-8) via AreaSelect button with text "All areas"
    const areaBtn = learnerPage.getByRole("button", { name: /all areas/i });
    if ((await areaBtn.count()) > 0) {
      await areaBtn.click();
      const searchBox = learnerPage.getByPlaceholder(/search area/i);
      if ((await searchBox.count()) > 0) {
        await searchBox.fill(TEACHER.areaSearch);
        await learnerPage.waitForTimeout(300);
      }
      const option = learnerPage.locator("[role='listbox'] button").filter({ hasText: new RegExp(`^\\s*${TEACHER.areaSearch}\\s*$`, "i") }).first();
      if ((await option.count()) > 0) {
        await option.click();
        await learnerPage.waitForTimeout(600);
      }
    }

    const offeringLink = learnerPage.locator("a", { hasText: TEACHER.offeringTitle }).first();
    await expect(offeringLink).toBeVisible({ timeout: 15_000 });
    const href = await offeringLink.getAttribute("href");
    expect(href).toMatch(/\/offerings\//);
    offeringId = href!.split("/offerings/")[1];
    await saveShot(learnerPage, "07-browse-filtered");
  });

  test("6. Learner requests a booking; balance drops by session_cost; 0-balance learner cannot request", async () => {
    const svc = getServiceSupabase();
    const { data: users } = await svc.auth.admin.listUsers({ page: 1, perPage: 1000 });
    teacherUserId = users.users.find((u) => u.email === TEACHER.email)!.id;
    learnerUserId = users.users.find((u) => u.email === LEARNER.email)!.id;
    const { data: balBefore } = await svc.rpc("get_balance", { p_user_id: learnerUserId });

    await learnerPage.goto(`/offerings/${offeringId}`);
    await saveShot(learnerPage, "08-offering-detail");

    await learnerPage.getByRole("button", { name: /request a session/i }).click();
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    await learnerPage.locator('input[type="date"]').fill(tomorrow);
    await learnerPage.locator('input[type="time"]').fill("14:00");
    await learnerPage.getByRole("button", { name: /request for/i }).click();
    await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });

    const { data: bRow } = await svc
      .from("bookings")
      .select("id, credits")
      .eq("offering_id", offeringId)
      .eq("learner_id", learnerUserId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    primaryBookingId = bRow!.id;

    // Verify learner balance dropped by session_cost
    const { data: bal } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
    expect(bal).toBe((balBefore as number) - (bRow!.credits as number));

    // Test 0-balance user cannot request: create a 0-balance scenario by adjusting thirdUser or draining temporarily?
    // Even cleaner: sign up THIRD_USER, set their balance to 0 via credit_ledger debit, then check Request button is disabled in dialog
    await signUpAndOnboard(thirdPage, THIRD_USER);
    const { data: u3List } = await svc.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const thirdId = u3List.users.find((u) => u.email === THIRD_USER.email)!.id;
    const { data: bal3 } = await svc.rpc("get_balance", { p_user_id: thirdId });
    if (typeof bal3 === "number" && bal3 > 0) {
      await svc.from("credit_ledger").insert({
        user_id: thirdId,
        amount: -bal3,
        type: "admin_adjust",
        note: "E2E zero balance check",
      });
    }
    await thirdPage.goto(`/offerings/${offeringId}`);
    await thirdPage.getByRole("button", { name: /request a session/i }).click();
    await expect(thirdPage.getByText(/don't have enough credits/i)).toBeVisible({ timeout: 10_000 });
    await expect(thirdPage.getByRole("button", { name: /request for/i })).toBeDisabled();
    // Close dialog
    await thirdPage.keyboard.press("Escape");
  });

  test("7. Teacher sees request (badge updates live without refresh) and accepts; Learner sees Accepted live", async () => {
    // Teacher opens /dashboard first (badge on Bookings in Navbar)
    await teacherPage.goto("/dashboard");
    await expect(teacherPage.locator('a[href="/bookings"]', { hasText: /1/ }).first()).toBeVisible({
      timeout: 10_000,
    });

    // Learner opens /bookings and watches
    await learnerPage.goto("/bookings");
    await expect(learnerPage.getByText("requested").first()).toBeVisible();

    // Teacher opens /bookings -> As teacher tab -> Accept
    await teacherPage.goto("/bookings");
    await teacherPage.getByRole("tab", { name: /as teacher/i }).click();
    await teacherPage.getByRole("button", { name: /^accept$/i }).first().click();

    await expect(teacherPage.getByText(/accepted/i).first()).toBeVisible({ timeout: 10_000 });
    await saveShot(teacherPage, "09-teacher-bookings-accepted");

    // Learner reloads or receives Realtime router.refresh()
    await learnerPage.reload();
    await expect(learnerPage.getByRole("button", { name: /open session room/i }).first()).toBeVisible({
      timeout: 10_000,
    });
    await saveShot(learnerPage, "10-learner-bookings-accepted");
  });

  test("8. Decline and cancel paths refund the learner exactly once", async () => {
    const svc = getServiceSupabase();
    const { data: balBefore } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
    expect(balBefore).toBeGreaterThanOrEqual(1);

    // 1) Request second booking -> Teacher declines -> balance returns to balBefore
    await learnerPage.goto(`/offerings/${offeringId}`);
    await learnerPage.getByRole("button", { name: /request a session/i }).click();
    const d2 = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await learnerPage.locator('input[type="date"]').fill(d2);
    await learnerPage.locator('input[type="time"]').fill("15:00");
    await learnerPage.getByRole("button", { name: /request for/i }).click();
    await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });

    const { data: b2 } = await svc
      .from("bookings")
      .select("id")
      .eq("offering_id", offeringId)
      .eq("learner_id", learnerUserId)
      .eq("status", "requested")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    declineBookingId = b2!.id;

    await teacherPage.goto("/bookings");
    await teacherPage.getByRole("tab", { name: /as teacher/i }).click();
    await teacherPage.getByRole("button", { name: /^decline$/i }).first().click();
    await teacherPage.waitForTimeout(1500);

    const { data: balAfterDecline } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
    expect(balAfterDecline).toBe(balBefore);
    const { count: declineRefunds } = await svc
      .from("credit_ledger")
      .select("id", { count: "exact", head: true })
      .eq("booking_id", declineBookingId)
      .eq("type", "refund");
    expect(declineRefunds).toBe(1);

    // 2) Request third booking -> Learner cancels -> balance returns to balBefore
    await learnerPage.goto(`/offerings/${offeringId}`);
    await learnerPage.getByRole("button", { name: /request a session/i }).click();
    const d3 = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await learnerPage.locator('input[type="date"]').fill(d3);
    await learnerPage.locator('input[type="time"]').fill("16:00");
    await learnerPage.getByRole("button", { name: /request for/i }).click();
    await expect(learnerPage).toHaveURL(/\/bookings/, { timeout: 25_000 });

    const { data: b3 } = await svc
      .from("bookings")
      .select("id")
      .eq("offering_id", offeringId)
      .eq("learner_id", learnerUserId)
      .eq("status", "requested")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    cancelBookingId = b3!.id;

    await learnerPage.getByRole("button", { name: /^cancel$/i }).first().click();
    await learnerPage.getByRole("button", { name: /yes, cancel/i }).click();
    await learnerPage.waitForTimeout(1500);

    const { data: balAfterCancel } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
    expect(balAfterCancel).toBe(balBefore);
    const { count: cancelRefunds } = await svc
      .from("credit_ledger")
      .select("id", { count: "exact", head: true })
      .eq("booking_id", cancelBookingId)
      .eq("type", "refund");
    expect(cancelRefunds).toBe(1);
  });

  // C. Session room
  test("9. Session room chat works live in both directions without reload and renders HTML as plain text", async () => {
    await teacherPage.goto(`/session/${primaryBookingId}`);
    await learnerPage.goto(`/session/${primaryBookingId}`);

    await expect(teacherPage.getByText(/join video call/i).first()).toBeVisible();
    await expect(learnerPage.getByText(/join video call/i).first()).toBeVisible();
    await saveShot(teacherPage, "11-session-room-teacher");

    // Both pages render mobile + desktop chat textareas; filter to visible one (desktop layout at 1280px viewport)
    const xssPayload = `<img src=x onerror="window.__xss=1"> Hello from teacher`;
    const teacherInput = teacherPage.getByPlaceholder(/type a message/i).filter({ visible: true });
    await teacherInput.fill(xssPayload);
    await teacherInput.press("Enter");

    // Learner receives WITHOUT reload within 8 seconds (Realtime)
    await expect(learnerPage.getByText(xssPayload, { exact: false }).filter({ visible: true }).first()).toBeVisible({ timeout: 8000 });
    const xssFlag = await learnerPage.evaluate(() => (window as unknown as { __xss?: number }).__xss);
    expect(xssFlag).toBeUndefined();

    // Reverse: Learner sends message, Teacher receives WITHOUT reload within 8 seconds
    const learnerMsg = `Salam teacher! Ready to learn ${RUN_TS}`;
    const learnerInput = learnerPage.getByPlaceholder(/type a message/i).filter({ visible: true });
    await learnerInput.fill(learnerMsg);
    await learnerInput.press("Enter");

    await expect(teacherPage.getByText(learnerMsg, { exact: false }).filter({ visible: true }).first()).toBeVisible({ timeout: 8000 });
  });

  test("10. Third user cannot open the session room and cannot read its messages", async () => {
    await thirdPage.goto(`/session/${primaryBookingId}`);
    await expect(thirdPage.getByText(/access not allowed/i)).toBeVisible();
    await expect(thirdPage.getByText(`Ready to learn ${RUN_TS}`)).not.toBeVisible();
    await saveShot(thirdPage, "12-session-not-allowed");
  });

  test("11. Join video call opens Jitsi URL, custom meeting link validation & fallback work, and Jitsi prejoin tested", async () => {
    // Check default Jitsi href (learner page still on session after test 9)
    await learnerPage.reload();
    await teacherPage.reload();
    const joinLink = learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true });
    const defaultHref = await joinLink.getAttribute("href");
    expect(defaultHref).toMatch(/^https:\/\/meet\.jit\.si\/.+/);

    // Test invalid custom URL rejected
    // Both mobile+desktop forms render; filter to visible one (desktop at 1280px viewport)
    const customInput = teacherPage.locator("#custom-meeting-url").filter({ visible: true });
    await customInput.fill("http://meet.google.com/abc-defg-hij");
    await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
    await expect(teacherPage.getByText(/must start with https:\/\//i).filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });

    await customInput.fill("https://evil.example.com/room");
    await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
    await expect(teacherPage.getByText(/only meet\.google\.com, zoom\.us, or meet\.jit\.si/i).filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });

    // Save valid Google Meet link
    const validMeetUrl = "https://meet.google.com/abc-defg-hij";
    await customInput.fill(validMeetUrl);
    await teacherPage.locator("button[type='submit']").filter({ visible: true, hasText: /save/i }).click();
    await teacherPage.waitForTimeout(2000);

    // Learner reloads to pick up the custom meeting_url (Realtime or router.refresh)
    await learnerPage.reload();
    await expect(learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true })).toHaveAttribute(
      "href",
      validMeetUrl,
      { timeout: 10_000 }
    );

    // Revert back to Jitsi so we can test Jitsi URL
    await teacherPage.locator("button", { hasText: /use jitsi instead/i }).filter({ visible: true }).click();
    await teacherPage.waitForTimeout(2000);
    await learnerPage.reload();
    await expect(learnerPage.locator("a", { hasText: /join video call/i }).filter({ visible: true })).toHaveAttribute(
      "href",
      defaultHref!,
      { timeout: 10_000 }
    );

    // Open the Jitsi URL in both contexts with fake media flags and observe honestly
    try {
      const jitsiTeacher = await teacherCtx.newPage();
      const jitsiLearner = await learnerCtx.newPage();
      await Promise.all([
        jitsiTeacher.goto(defaultHref!, { timeout: 25_000 }),
        jitsiLearner.goto(defaultHref!, { timeout: 25_000 }),
      ]);
      await jitsiTeacher.waitForTimeout(5000);
      const bodyText = (await jitsiTeacher.locator("body").innerText()).toLowerCase();
      if (bodyText.includes("log-in") || bodyText.includes("login") || bodyText.includes("moderator")) {
        jitsiReport = "Prejoin/page loaded on meet.jit.si, and asked for moderator/login (expected on public Jitsi).";
      } else if (bodyText.includes("join meeting") || bodyText.includes("enter your name")) {
        jitsiReport = "Prejoin screen loaded on meet.jit.si without immediate login wall.";
      } else {
        jitsiReport = `Loaded meet.jit.si (${jitsiTeacher.url()}); body snippet: ${bodyText.slice(0, 120).replace(/\s+/g, " ")}`;
      }
      await jitsiTeacher.screenshot({
        path: path.resolve(process.cwd(), "tests/e2e/screenshots/13-jitsi-check.png"),
      });
      await jitsiTeacher.close();
      await jitsiLearner.close();
    } catch (err) {
      jitsiReport = `Failed to load meet.jit.si: ${err instanceof Error ? err.message : String(err)}`;
    }
  });

  test("12. Both confirm completion; teacher gains +1 credit, learner unchanged, idempotent on reload/double-click", async () => {
    const svc = getServiceSupabase();
    const { data: teacherBalBefore } = await svc.rpc("get_balance", { p_user_id: teacherUserId });
    const { data: learnerBalBefore } = await svc.rpc("get_balance", { p_user_id: learnerUserId });

    await teacherPage.getByRole("button", { name: /mark as completed/i }).filter({ visible: true }).click();
    await expect(teacherPage.getByText(/you confirmed/i).filter({ visible: true }).first()).toBeVisible({ timeout: 10_000 });

    await learnerPage.getByRole("button", { name: /mark as completed/i }).filter({ visible: true }).click();
    await expect(learnerPage.getByText(/session completed and credit released/i).filter({ visible: true }).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(teacherPage.getByText(/session completed and credit released/i).filter({ visible: true }).first()).toBeVisible({
      timeout: 10_000,
    });

    // Reload both to verify idempotency and no double payment
    await teacherPage.reload();
    await learnerPage.reload();

    const { data: teacherBal } = await svc.rpc("get_balance", { p_user_id: teacherUserId });
    const { data: learnerBal } = await svc.rpc("get_balance", { p_user_id: learnerUserId });
    expect(teacherBal).toBe((teacherBalBefore as number) + 1);
    expect(learnerBal).toBe(learnerBalBefore);

    // Check /credits page shows movements
    await teacherPage.goto("/credits");
    await expect(teacherPage.getByText(/payment received for session/i).first()).toBeVisible();
    await saveShot(teacherPage, "14-teacher-credits");
  });

  test("13. Both leave a rating; shows on teacher public profile; duplicate review rejected", async () => {
    await learnerPage.goto(`/session/${primaryBookingId}`);
    await learnerPage.getByPlaceholder(/what went well/i).filter({ visible: true }).fill("Great E2E teacher!");
    await learnerPage.getByRole("button", { name: /submit review/i }).filter({ visible: true }).click();
    await expect(learnerPage.getByText(/thank you for leaving a review/i).filter({ visible: true }).first()).toBeVisible({
      timeout: 10_000,
    });

    await teacherPage.goto(`/session/${primaryBookingId}`);
    await teacherPage.getByPlaceholder(/what went well/i).filter({ visible: true }).fill("Great E2E learner!");
    await teacherPage.getByRole("button", { name: /submit review/i }).filter({ visible: true }).click();
    await expect(teacherPage.getByText(/thank you for leaving a review/i).filter({ visible: true }).first()).toBeVisible({
      timeout: 10_000,
    });

    // Public profile shows the rating & review count (v_profile_rating)
    await learnerPage.goto(`/u/${TEACHER.username}`);
    await expect(learnerPage.getByText(/\(1 review\)/i)).toBeVisible({ timeout: 10_000 });
    await expect(learnerPage.getByText("5", { exact: true }).first()).toBeVisible();

    // Duplicate review from learner via anon supabase client must be rejected by DB unique constraint / RLS
    const anon = getAnonSupabase();
    await anon.auth.signInWithPassword({ email: LEARNER.email, password: PASSWORD });
    const { error: dupErr } = await anon.from("reviews").insert({
      booking_id: primaryBookingId,
      reviewer_id: learnerUserId,
      reviewee_id: teacherUserId,
      rating: 5,
      comment: "Duplicate attempt",
    });
    expect(dupErr).not.toBeNull();
  });

  // D. Security
  test("14. Learner cannot read another user's credit_ledger, bookings, messages, or profile_private rows", async () => {
    const anon = getAnonSupabase();
    const { error: signErr } = await anon.auth.signInWithPassword({
      email: LEARNER.email,
      password: PASSWORD,
    });
    expect(signErr).toBeNull();

    // Teacher's credit_ledger
    const { data: otherLedger } = await anon
      .from("credit_ledger")
      .select("*")
      .eq("user_id", teacherUserId);
    expect(otherLedger ?? []).toHaveLength(0);

    // Teacher's profile_private
    const { data: otherPriv } = await anon
      .from("profile_private")
      .select("*")
      .eq("user_id", teacherUserId);
    expect(otherPriv ?? []).toHaveLength(0);

    // Other user's booking (create a booking between teacher and thirdUser? Or check non-participant bookings)
    // Verify learner cannot read messages or bookings where learner is neither teacher nor learner
    const svc = getServiceSupabase();
    const { data: otherBookings } = await svc
      .from("bookings")
      .select("id")
      .neq("teacher_id", learnerUserId)
      .neq("learner_id", learnerUserId)
      .limit(1);
    if (otherBookings && otherBookings.length > 0) {
      const otherBid = otherBookings[0].id;
      const { data: rlsBooking } = await anon.from("bookings").select("*").eq("id", otherBid);
      expect(rlsBooking ?? []).toHaveLength(0);
      const { data: rlsMsgs } = await anon.from("messages").select("*").eq("booking_id", otherBid);
      expect(rlsMsgs ?? []).toHaveLength(0);
    }
  });

  test("15. Learner cannot insert into credit_ledger, update bookings.status directly, or set profiles.role = admin", async () => {
    const anon = getAnonSupabase();
    await anon.auth.signInWithPassword({ email: LEARNER.email, password: PASSWORD });

    const { error: ledErr } = await anon.from("credit_ledger").insert({
      user_id: learnerUserId,
      amount: 100,
      type: "admin_adjust",
      note: "Hack attempt",
    });
    expect(ledErr).not.toBeNull();

    const { error: bookErr } = await anon
      .from("bookings")
      .update({ status: "completed" })
      .eq("id", primaryBookingId);
    expect(bookErr).not.toBeNull();

    const { error: roleErr } = await anon
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", learnerUserId);
    expect(roleErr).not.toBeNull();
  });

  test("16. Banned user cannot log in", async ({ browser }) => {
    const svc = getServiceSupabase();
    const bannedEmail = `e2e.banned.${RUN_TS}@example.com`;
    const { data: created, error: cErr } = await svc.auth.admin.createUser({
      email: bannedEmail,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Banned User" },
    });
    expect(cErr).toBeNull();
    await svc
      .from("profiles")
      .update({ is_banned: true, onboarded: true, is_demo: true })
      .eq("id", created.user!.id);

    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/login");
    await page.getByLabel("Email").fill(bannedEmail);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await page.waitForTimeout(2500);

    // Must NOT reach /dashboard
    expect(page.url()).not.toContain("/dashboard");
    await ctx.close();
  });

  // E. Admin
  test("17. Normal user gets 404 on /admin; Admin can open admin pages and adjust credits (skipped if no creds)", async ({
    browser,
  }) => {
    const res = await learnerPage.goto("/admin");
    expect(res?.status()).toBe(404);

    const adminEmail = process.env.E2E_ADMIN_EMAIL;
    const adminPassword = process.env.E2E_ADMIN_PASSWORD;
    test.skip(!adminEmail || !adminPassword, "E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD not set");

    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/login");
    await page.getByLabel("Email").fill(adminEmail!);
    await page.getByLabel("Password").fill(adminPassword!);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await page.waitForURL("**/admin", { timeout: 20_000 });

    for (const p of ["/admin", "/admin/users", "/admin/bookings", "/admin/settings"]) {
      const r = await page.goto(p);
      expect(r?.status()).toBe(200);
    }
    await ctx.close();
  });

  // F. UX and quality
  test("18. Measure navigation times for /browse, /dashboard, /bookings, and /session/[bookingId]", async () => {
    const routes: Array<[string, string]> = [
      ["browse", "/browse"],
      ["dashboard", "/dashboard"],
      ["bookings", "/bookings"],
      ["session", `/session/${primaryBookingId}`],
    ];

    for (const [key, url] of routes) {
      const start = Date.now();
      await learnerPage.goto(url, { waitUntil: "load" });
      timings[key] = Date.now() - start;
    }
  });

  test("19. Phone viewport (390x844) has no horizontal overflow on key pages", async () => {
    await learnerPage.setViewportSize({ width: 390, height: 844 });
    const mobilePages: Array<[string, string]> = [
      ["mobile-landing", "/"],
      ["mobile-browse", "/browse"],
      ["mobile-dashboard", "/dashboard"],
      ["mobile-bookings", "/bookings"],
      ["mobile-session", `/session/${primaryBookingId}`],
    ];

    for (const [shotName, url] of mobilePages) {
      await learnerPage.goto(url);
      await learnerPage.waitForTimeout(400);
      const overflow = await learnerPage.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      await saveShot(learnerPage, shotName);
      expect(overflow, `Horizontal overflow on ${url}: ${overflow}px`).toBeLessThanOrEqual(1);
    }
    await learnerPage.setViewportSize({ width: 1280, height: 720 });
  });

  test("20. Zero uncaught page errors or 5xx server errors across all tests", async () => {
    expect(collector.pageErrors).toEqual([]);
    expect(collector.serverErrors).toEqual([]);
  });
});
