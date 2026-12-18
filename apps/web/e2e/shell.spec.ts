import { expect, test } from "@playwright/test";

test("authenticated shell: login, navigation, and mobile drawer accessibility", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const suffix = Date.now();
  const email = `shell-${suffix}@example.com`;
  const password = "shell-password-456";

  await page.goto("/register");
  await page.getByLabel("Name").fill("Shell Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/);

  await page.reload();
  await expect(page).toHaveURL(/\/app$/);

  const desktopNavigation = page.getByRole("navigation", {
    name: "Workspace navigation",
  });
  const header = page.getByRole("banner");
  await expect(page.locator("aside")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeHidden();

  await desktopNavigation.getByRole("link", { name: "Applications" }).click();
  await expect(page).toHaveURL(/\/app\/applications$/);
  await expect(
    desktopNavigation.getByRole("link", { name: "Applications" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(header).toContainText("Applications");

  await desktopNavigation.getByRole("link", { name: "Tasks" }).click();
  await expect(page).toHaveURL(/\/app\/tasks$/);
  await expect(
    desktopNavigation.getByRole("link", { name: "Tasks" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(header).toContainText("Tasks");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/applications");
  await expect(
    page.getByRole("heading", { name: "Applications", exact: true }),
  ).toBeVisible();
  await expect(page.locator("aside")).toBeHidden();

  const openNavigation = page.getByRole("button", {
    name: "Open navigation",
  });
  await expect(openNavigation).toBeVisible();
  const dialog = page.getByRole("dialog", { name: "Navigation" });

  await openNavigation.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(
    dialog.getByRole("button", { name: "Close navigation" }),
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(openNavigation).toBeFocused();

  await openNavigation.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(384, 422);
  await expect(dialog).toBeHidden();
  await expect(openNavigation).toBeFocused();

  await openNavigation.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("link", { name: "Tasks" }).click();
  await expect(page).toHaveURL(/\/app\/tasks$/);
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Tasks", exact: true }),
  ).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
