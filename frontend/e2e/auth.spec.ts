import { expect, test } from "@playwright/test";

test("register, sign out, and login flow works end-to-end", async ({ page }) => {
  const uniqueEmail = `e2e-${Date.now()}@devflow.local`;

  await page.goto("/register");
  await page.getByLabel(/full name/i).fill("E2E Developer");
  await page.getByLabel(/work or personal email/i).fill(uniqueEmail);
  await page.getByLabel(/workspace name/i).fill("E2E Workspace");
  await page.getByLabel(/^password$/i).fill("StrongPass123");
  await page.getByLabel(/confirm password/i).fill("StrongPass123");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "E2E Workspace" })).toBeVisible();

  // Sign out via profile menu
  await page.getByRole("button", { name: /e2e developer/i }).click();
  await page.getByRole("button", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login/);

  // Sign back in
  await page.getByLabel(/email address/i).fill(uniqueEmail);
  await page.getByLabel(/^password$/i).fill("StrongPass123");
  await page.getByRole("button", { name: /sign in/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "E2E Workspace" })).toBeVisible();
});
