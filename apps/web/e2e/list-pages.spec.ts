import { writeFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

const viewports = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 360, height: 800 },
];
const LONG_WORD = "Internationalization".repeat(4);
const LONG_TITLE = `Follow up about the Senior Platform Reliability Engineer role ${LONG_WORD}`;
const LONG_NAME = `Alexandria Montgomery-Fitzgerald ${LONG_WORD}`;
const LONG_COMPANY = `Consolidated Engineering ${LONG_WORD}`;

// Saving needs the session, which loads after the page itself.
async function openPage(page: Page, path: string) {
  await page.goto(path);
  await expect(
    page.getByRole("button", { name: "Account menu for List Tester" }),
  ).toBeEnabled();
}

async function expectNoOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `overflow on ${label}`).toBeLessThanOrEqual(0);
}

async function expectInViewport(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

test("list rows, menus, uploads, and stacked applications work at each size", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const password = "lists-password-456";
  await page.goto("/register");
  await page.getByLabel("Name").fill("List Tester");
  await page.getByLabel("Email").fill(`lists-${Date.now()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });

  await page.goto("/app/applications/new");
  await page.getByLabel("Company name").fill(LONG_COMPANY);
  await page.getByLabel("Job title").fill(LONG_TITLE);
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page).toHaveURL(/\/app\/applications\/[0-9a-f-]+$/);

  await openPage(page, "/app/tasks");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill(LONG_TITLE);
  await page.getByLabel("Due date and time (optional)").fill("2020-01-01T09:00");
  await page.getByLabel("Description (optional)").fill("Mention the portfolio. ".repeat(20));
  await page.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("heading", { name: LONG_TITLE })).toBeVisible();

  await openPage(page, "/app/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByLabel("Full name").fill(LONG_NAME);
  await page.getByLabel("Company").fill(LONG_COMPANY);
  await page.getByLabel("Email").fill(`${"long.address.".repeat(4)}name@example.com`);
  await page.getByRole("dialog").getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByRole("heading", { name: LONG_NAME })).toBeVisible();

  const clickedFile = testInfo.outputPath("clicked-resume.txt");
  const droppedFile = testInfo.outputPath(`dropped-${"portfolio-".repeat(5)}.txt`);
  await writeFile(clickedFile, "Resume chosen with the file picker");
  await writeFile(droppedFile, "Portfolio dropped on the page");

  await openPage(page, "/app/documents");
  const uploadButton = page.getByRole("button", { name: "Upload document" });
  await uploadButton.click();
  const dialog = page.getByRole("dialog", { name: "Upload document" });
  const dropZone = dialog.locator("label").filter({ hasText: "Drag and drop" });
  const clickChooser = page.waitForEvent("filechooser");
  await dropZone.click();
  await (await clickChooser).setFiles(clickedFile);
  await expect(dialog.getByText("clicked-resume.txt")).toBeVisible();
  for (const key of ["Enter", "Space"]) {
    const keyChooser = page.waitForEvent("filechooser");
    await dialog.getByLabel("Document file").press(key);
    await (await keyChooser).setFiles(clickedFile);
  }
  await dialog.getByRole("button", { name: "Save document" }).click();
  await expect(page.getByText("Document uploaded.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "clicked-resume" })).toBeVisible();

  await uploadButton.click();
  // Chromium's own drag input delivers a real file from disk to the page.
  const session = await page.context().newCDPSession(page);
  const zoneBox = (await dropZone.boundingBox())!;
  for (const type of ["dragEnter", "dragOver", "drop"] as const) {
    await session.send("Input.dispatchDragEvent", {
      type,
      x: zoneBox.x + zoneBox.width / 2,
      y: zoneBox.y + zoneBox.height / 2,
      data: { items: [], files: [droppedFile], dragOperationsMask: 1 },
    });
  }
  await expect(dialog.getByText(/^dropped-portfolio/)).toBeVisible();
  await dialog.getByLabel("Title (optional)").fill(LONG_TITLE);
  await dialog.getByRole("button", { name: "Save document" }).click();
  await expect(page.getByRole("heading", { name: LONG_TITLE })).toBeVisible();

  const lists = [
    { path: "/app/tasks", title: LONG_TITLE, action: "Complete" },
    { path: "/app/contacts", title: LONG_NAME, action: "Show applications" },
    { path: "/app/documents", title: LONG_TITLE, action: "Download" },
  ];
  for (const viewport of viewports) {
    const size = `${viewport.width}x${viewport.height}`;
    await page.setViewportSize(viewport);
    for (const { path, title, action } of lists) {
      await page.goto(path);
      const row = page.getByRole("listitem").filter({
        has: page.getByRole("heading", { name: title }),
      });
      await expect(row.getByRole("button", { name: action })).toBeVisible();
      await expectNoOverflow(page, `${path} at ${size}`);

      const trigger = row.getByRole("button", { name: /^More actions for/ });
      await trigger.press("ArrowDown");
      const menu = page.getByRole("menu");
      await expect(menu.getByRole("menuitem", { name: "Edit" })).toBeFocused();
      await expectInViewport(page, menu);
      await testInfo.attach(`${path} ${size}`, {
        body: await page.screenshot({
          path: process.env.LIST_SCREENSHOTS &&
            `${process.env.LIST_SCREENSHOTS}/${path.split("/").pop()}-${size}.png`,
        }),
        contentType: "image/png",
      });
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(trigger).toBeFocused();
    }

    await uploadButton.click();
    await expectInViewport(page, dialog);
    await page.keyboard.press("Escape");
    await expect(uploadButton).toBeFocused();

    await page.goto("/app/applications");
    const table = page.getByRole("region", { name: "Application results" });
    const stacked = page.getByRole("list", { name: "Application results" });
    const mobile = viewport.width < 640;
    await expect(mobile ? stacked : table).toBeVisible();
    await expect(mobile ? table : stacked).toBeHidden();
    await expectNoOverflow(page, `applications at ${size}`);
    if (mobile) {
      const edit = stacked.getByRole("link", { name: `Edit ${LONG_TITLE}` });
      for (const item of [
        stacked.getByRole("link", { name: LONG_TITLE, exact: true }),
        stacked.getByText("Saved", { exact: true }),
        stacked.getByText("Location"),
        stacked.getByText("Not applied"),
        edit,
      ]) {
        await item.scrollIntoViewIfNeeded();
        await expectInViewport(page, item);
      }
    }
  }
});
