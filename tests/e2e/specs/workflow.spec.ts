import { expect, test, type Page } from "@playwright/test";

const API = process.env.E2E_API_URL || "http://localhost:4200";
const uid = () => Math.random().toString(36).slice(2, 10);

/** Abort and record any browser request that leaves localhost. */
function guardOutbound(page: Page): string[] {
  const blocked: string[] = [];
  page.route("**/*", (route) => {
    const host = new URL(route.request().url()).hostname;
    if (host === "localhost" || host === "127.0.0.1") return route.continue();
    blocked.push(route.request().url());
    return route.abort();
  });
  return blocked;
}

async function signup(page: Page, org: string) {
  const email = `e2e_${uid()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("E2E Owner");
  await page.getByLabel("Business name").fill(org);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel(/^Password/).fill("e2e-password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  return email;
}

async function onboard(page: Page, business: string) {
  await page.getByLabel(/^Business name/).fill(business);
  await page.getByLabel(/^Industry/).fill("Food & Beverage");
  await page.getByLabel(/^Country/).fill("Nigeria");
  await page.getByLabel(/^Time zone/).fill("Africa/Lagos");
  await page.getByLabel(/^What does the business do/).fill("Neighbourhood sourdough bakery.");
  await page.getByLabel("Voice tone").selectOption("Warm");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("unauthenticated dashboard redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("signup → onboarding → generate → approve → simulated publish", async ({ page }) => {
  const blocked = guardOutbound(page);
  await signup(page, `E2E Bakery ${uid()}`);
  await onboard(page, "E2E Bakery");

  // Modes are visible and honest.
  await expect(page.getByTestId("ai-mode")).toContainText("MOCK");
  await expect(page.getByTestId("mode-banner")).toContainText("SIMULATED");

  await page.getByRole("button", { name: /Generate weekly batch/ }).click();
  const items = page.getByTestId("content-item");
  await expect(items).toHaveCount(4);
  for (const p of await page.getByTestId("provider").allTextContents()) expect(p).toContain("AI: mock");

  const first = items.first();
  await expect(first).toHaveAttribute("data-status", "AWAITING_APPROVAL");
  await expect(first.getByRole("button", { name: /Publish/ })).toHaveCount(0); // cannot publish before approval

  await first.getByRole("button", { name: "Approve" }).click();
  await expect(first).toHaveAttribute("data-status", "APPROVED");
  await first.getByRole("button", { name: "Publish (simulated)" }).click();
  await expect(first).toHaveAttribute("data-status", "SIMULATED_PUBLISHED");
  await expect(first.getByTestId("status")).toContainText("not posted");

  // Editing an approved item sends it back for approval.
  const second = items.nth(1);
  await second.getByRole("button", { name: "Approve" }).click();
  await expect(second).toHaveAttribute("data-status", "APPROVED");
  await second.getByRole("button", { name: "Edit" }).click();
  await second.getByLabel("Edit caption").fill("Edited caption after approval");
  await second.getByRole("button", { name: "Save" }).click();
  await expect(second).toHaveAttribute("data-status", "AWAITING_APPROVAL");

  expect(blocked, `browser attempted external requests: ${blocked.join(", ")}`).toEqual([]);
});

test("a second tenant cannot read or act on the first tenant's content", async ({ page, request }) => {
  await signup(page, `Tenant A ${uid()}`);
  await onboard(page, "Tenant A");
  await page.getByRole("button", { name: /Generate weekly batch/ }).click();
  await expect(page.getByTestId("content-item")).toHaveCount(4);
  const aOrg = await page.evaluate(() => localStorage.getItem("org_id"));
  const aToken = await page.evaluate(() => localStorage.getItem("token"));
  const aItems = await (await request.get(`${API}/calendar/items/${aOrg}`, { headers: { Authorization: `Bearer ${aToken}` } })).json();

  const reg = await request.post(`${API}/auth/register`, {
    data: { email: `e2e_b_${uid()}@example.com`, password: "e2e-password-123", full_name: "B", organization_name: "Tenant B" },
  });
  expect(reg.ok()).toBeTruthy();
  const b = await reg.json();
  const hb = { Authorization: `Bearer ${b.access_token}` };

  expect((await request.get(`${API}/calendar/items/${aOrg}`, { headers: hb })).status()).toBe(404);
  expect((await request.post(`${API}/calendar/approve/${aItems[0].id}`, { headers: hb })).status()).toBe(404);
  expect((await request.post(`${API}/publishing/trigger/${aItems[0].id}`, { headers: hb })).status()).toBe(404);
  expect((await request.get(`${API}/calendar/items/${aOrg}`)).status()).toBe(401);
});

test("logout invalidates the session", async ({ page, request }) => {
  await signup(page, `Logout ${uid()}`);
  const token = await page.evaluate(() => localStorage.getItem("token"));
  await onboard(page, "Logout Co");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await request.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).status()).toBe(401);
});
