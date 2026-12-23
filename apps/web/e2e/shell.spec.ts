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

  const searchInput = header.getByRole("searchbox", {
    name: "Search applications, tasks, contacts",
  });
  await expect(searchInput).toBeVisible();
  await expect(
    header.getByRole("button", { name: "Account menu for Shell Tester" }),
  ).toBeVisible();

  await desktopNavigation.getByRole("link", { name: "Applications" }).click();
  await expect(page).toHaveURL(/\/app\/applications$/);
  await expect(
    desktopNavigation.getByRole("link", { name: "Applications" }),
  ).toHaveAttribute("aria-current", "page");

  await desktopNavigation.getByRole("link", { name: "Tasks" }).click();
  await expect(page).toHaveURL(/\/app\/tasks$/);
  await expect(
    desktopNavigation.getByRole("link", { name: "Tasks" }),
  ).toHaveAttribute("aria-current", "page");

  await header
    .getByRole("button", { name: "Account menu for Shell Tester" })
    .click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page
    .getByRole("alertdialog", { name: "Sign out?" })
    .getByRole("button", { name: "Sign out" })
    .click();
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
  // Stay on the backdrop: the right edge is reserved for the scrollbar.
  await page.mouse.click(350, 422);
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

test("dashboard header and panels fit target viewports without horizontal overflow", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const suffix = Date.now();
  const email = `responsive-${suffix}@example.com`;
  const password = "responsive-password-456";
  const name = "Responsive Tester";
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 360, height: 800 },
  ];

  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });
  await expect(
    page.getByRole("heading", {
      name: /Good (morning|afternoon|evening), Responsive Tester!/,
    }),
  ).toBeVisible();

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto("/app");
    const header = page.getByRole("banner");
    const searchInput = header.getByRole("searchbox", {
      name: "Search applications, tasks, contacts",
    });
    await expect(searchInput).toBeVisible();
    await expect(
      header.getByRole("button", {
        name: `Account menu for ${name}`,
      }),
    ).toBeVisible();
    await expect(
      header.getByRole("button", { name: /^Notifications/ }),
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow, `overflow at ${viewport.width}x${viewport.height}`).toBe(false);

    if (viewport.width >= 1024) {
      await expect(page.locator("aside")).toBeVisible();
      await expect(
        header.getByRole("button", { name: "Open navigation" }),
      ).toBeHidden();
    } else {
      await expect(page.locator("aside")).toBeHidden();
      await expect(
        header.getByRole("button", { name: "Open navigation" }),
      ).toBeVisible();
    }

    await searchInput.fill("no-such-workspace-item");
    const results = page.getByRole("region", { name: "Search results" });
    await expect(results).toBeVisible();
    await expect(results.getByText("No results for “no-such-workspace-item”.")).toBeVisible();
    await expectPanelInViewport(page, results);
    await page.keyboard.press("Escape");
    await expect(results).toBeHidden();

    await header.getByRole("button", { name: /^Notifications/ }).click();
    const notifications = page.getByRole("dialog", { name: "Notifications" });
    await expect(notifications).toBeVisible();
    await expectPanelInViewport(page, notifications);
    await page.keyboard.press("Escape");
    await expect(notifications).toBeHidden();

    await header
      .getByRole("button", { name: `Account menu for ${name}` })
      .click();
    const accountMenu = page.getByRole("menu", { name: "Account menu" });
    await expect(accountMenu).toBeVisible();
    await expect(
      accountMenu.getByRole("menuitem"),
    ).toHaveText(["Account settings", "Sign out"]);
    await expect(
      accountMenu.getByRole("menuitem", { name: "Account settings" }),
    ).toHaveAttribute("href", "/settings");
    await expectPanelInViewport(page, accountMenu);
    await page.keyboard.press("Escape");
    await expect(accountMenu).toBeHidden();

    const avatar = header.getByRole("button", {
      name: `Account menu for ${name}`,
    });
    const signOutDialog = page.getByRole("alertdialog", { name: "Sign out?" });
    const cancel = signOutDialog.getByRole("button", { name: "Cancel" });
    for (const dismiss of [
      () => cancel.click(),
      () => page.keyboard.press("Escape"),
      () => signOutDialog.getByRole("button", { name: "Close dialog" }).click(),
    ]) {
      await avatar.click();
      await accountMenu.getByRole("menuitem", { name: "Sign out" }).click();
      await expect(cancel).toBeFocused();
      await expectPanelInViewport(page, signOutDialog);
      await dismiss();
      await expect(signOutDialog).toBeHidden();
      await expect(avatar).toBeFocused();
    }
    await expect(page).toHaveURL(/\/app$/);
  }
});

async function expectPanelInViewport(
  page: import("@playwright/test").Page,
  panel: import("@playwright/test").Locator,
) {
  const viewport = page.viewportSize();
  const box = await panel.boundingBox();
  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();
  if (!viewport || !box) return;
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.y).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
}
