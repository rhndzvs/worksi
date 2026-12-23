import { expect, test, type Page } from "@playwright/test";

// Headless Chromium hides scrollbars by default, which would hide layout shifts.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
];

async function titleLeft(page: Page) {
  const title = page.getByRole("main").getByRole("heading", { level: 1 });
  await expect(title).toBeVisible();
  return title.evaluate((element) => element.getBoundingClientRect().left);
}

test("workspace pages share one left edge without overflow or scrollbar shift", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const password = "layout-password-456";
  await page.goto("/register");
  await page.getByLabel("Name").fill("Layout Tester");
  await page.getByLabel("Email").fill(`layout-${Date.now()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });

  await page.goto("/app/applications/new");
  await page.getByLabel("Company name").fill("Layout Company");
  await page.getByLabel("Job title").fill("Layout Engineer");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page).toHaveURL(/\/app\/applications\/[0-9a-f-]+$/);
  const applicationPath = new URL(page.url()).pathname;

  const paths = [
    "/app",
    "/app/applications",
    applicationPath,
    "/app/tasks",
    "/app/contacts",
    "/app/documents",
    "/app/data-export",
    "/settings",
    "/app/applications/new",
    `${applicationPath}/edit`,
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const size = `${viewport.width}x${viewport.height}`;
    let expectedLeft: number | undefined;
    for (const path of paths) {
      await page.goto(path);
      const left = await titleLeft(page);
      expectedLeft ??= left;
      expect(
        Math.abs(left - expectedLeft),
        `title position on ${path} at ${size}`,
      ).toBeLessThan(1);
      // The body excludes reserved scrollbar space; clientWidth may not.
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.body.getBoundingClientRect().width,
      );
      expect(overflow, `overflow on ${path} at ${size}`).toBeLessThanOrEqual(0);
    }

    await page.goto("/app/tasks");
    const beforeDialog = await titleLeft(page);
    await page.getByRole("button", { name: "Add task" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // The page behind a modal is still laid out, so measure it directly.
    const duringDialog = await page
      .locator("main h1")
      .evaluate((element) => element.getBoundingClientRect().left);
    expect(duringDialog, `dialog shift at ${size}`).toBe(beforeDialog);
    await page.keyboard.press("Escape");

    if (viewport.width < 1024) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
      const duringMenu = await page
        .locator("main h1")
        .evaluate((element) => element.getBoundingClientRect().left);
      expect(duringMenu, `menu shift at ${size}`).toBe(beforeDialog);
    }
  }
});
