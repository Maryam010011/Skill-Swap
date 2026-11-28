import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";

export function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

export function getAnonSupabase() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function getServiceSupabase() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const SCREENSHOT_DIR = path.resolve(process.cwd(), "tests/e2e/screenshots");

export async function saveShot(page: Page, name: string) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, `${name}.png`),
    fullPage: true,
  });
}

export interface ErrorCollector {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  serverErrors: string[];
}

export function attachErrorCollector(page: Page, collector: ErrorCollector, label: string) {
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      collector.consoleErrors.push(`[${label}] ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    collector.pageErrors.push(`[${label}] ${err.message}`);
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    // Ignore aborted navigations or external Jitsi telemetry
    if (url.includes("meet.jit.si")) return;
    collector.failedRequests.push(
      `[${label}] ${req.method()} ${url} (${req.failure()?.errorText ?? "failed"})`
    );
  });
  page.on("response", (res) => {
    const url = res.url();
    if (url.includes("meet.jit.si")) return;
    if (res.status() >= 500) {
      collector.serverErrors.push(`[${label}] ${res.status()} ${url}`);
    }
  });
}

export async function signUpAndOnboard(
  page: Page,
  opts: {
    fullName: string;
    email: string;
    password: string;
    username: string;
    bio: string;
    areaSearch: string;
    phone: string;
    contactNote: string;
    teachSkillName: string;
    learnSkillName: string;
  }
) {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(opts.fullName);
  await page.getByLabel("Email").fill(opts.email);
  await page.getByLabel("Password", { exact: true }).fill(opts.password);
  await page.getByLabel("Confirm password").fill(opts.password);
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/onboarding/, { timeout: 25_000 });

  // Step 1
  const usernameInput = page.locator("#onboard-username");
  await usernameInput.fill(opts.username);
  // Wait for availability check
  await page.getByText("Available").waitFor({ timeout: 10_000 });
  await page.locator("#onboard-bio").fill(opts.bio);

  // Select area
  await page.locator("#onboard-area").click();
  await page.getByRole("option", { name: new RegExp(opts.areaSearch, "i") }).first().click();

  await page.locator("#onboard-phone").fill(opts.phone);
  await page.locator("#onboard-contact-note").fill(opts.contactNote);
  await page.getByRole("button", { name: /continue to skills/i }).click();

  // Step 2: teach & learn skills
  await page.getByText("Choose your skills").waitFor({ timeout: 10_000 });
  const teachSection = page.locator("div", { hasText: "Skills I can teach" }).first();
  await page.getByRole("button", { name: new RegExp(`^${opts.teachSkillName}`, "i") }).first().click();
  void teachSection;

  // Click the second occurrence for learn (in the "Skills I want to learn" section)
  const learnButtons = page.getByRole("button", { name: new RegExp(`^${opts.learnSkillName}`, "i") });
  const count = await learnButtons.count();
  await learnButtons.nth(count > 1 ? 1 : 0).click();

  await page.getByRole("button", { name: /finish setup/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 25_000 });
}
