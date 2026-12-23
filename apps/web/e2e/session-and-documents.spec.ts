import { expect, test } from "@playwright/test";
import { API_URL } from "./environment";

test("saving waits for the session, and documents keep their details and links", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const password = "session-password-456";
  await page.goto("/register");
  await page.getByLabel("Name").fill("Session Tester");
  await page.getByLabel("Email").fill(`session-${Date.now()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });

  // Hold the session request open to reproduce saving right after page load.
  let finishSession = () => {};
  const session = new Promise<void>((resolve) => {
    finishSession = resolve;
  });
  await page.route("**/api/v1/auth/me", async (route) => {
    await session;
    await route.continue();
  });
  await page.goto("/app/tasks");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill("Early task");
  await page.getByLabel("Task title").press("Enter");
  const saveTask = page.getByRole("button", { name: "Create task" });
  await expect(saveTask).toBeDisabled();
  await expect(page.getByText(/session has expired/)).toHaveCount(0);
  finishSession();
  await saveTask.click();
  await expect(page.getByRole("heading", { name: "Early task" })).toBeVisible();
  await page.unroute("**/api/v1/auth/me");

  await page.goto("/app/applications/new");
  await page.getByLabel("Company name").fill("Session Company");
  await page.getByLabel("Job title").fill("Session Engineer");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page).toHaveURL(/\/app\/applications\/[0-9a-f-]+$/);

  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("button", { name: "Add document" }).click();
  await page.getByRole("button", { name: "Upload document" }).click();
  const dialog = page.getByRole("dialog", { name: "Upload document" });
  const chooser = page.waitForEvent("filechooser");
  await dialog.locator("label").filter({ hasText: "Drag and drop" }).click();
  await (await chooser).setFiles({
    name: "linked-resume.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Resume linked to an application"),
  });
  await dialog.getByLabel("Description (optional)").fill("First line\nSecond line");
  await dialog.getByRole("button", { name: "Save document" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("linked-resume", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add document" })).toBeFocused();

  const readDescription = async () => {
    const response = await page.request.get(`${API_URL}/api/v1/documents`);
    return (await response.json()).items[0].description as string;
  };
  const original = await readDescription();
  expect(original.split(/\r?\n/)).toEqual(["First line", "Second line"]);

  await page.goto("/app/documents");
  await expect(page.getByText(/ · 1 application$/)).toBeVisible();
  const edit = async (description?: string) => {
    await page
      .getByRole("button", { name: "More actions for linked-resume" })
      .click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    if (description) await page.getByLabel("Description").fill(description);
    const updated = page.waitForResponse(
      (response) => response.request().method() === "PATCH" && response.ok(),
    );
    await page.getByRole("button", { name: "Save details" }).click();
    await updated;
    await expect(page.getByRole("button", { name: "Save details" })).toBeHidden();
  };
  await edit();
  expect(await readDescription()).toBe(original);
  await edit("Changed\n\nStill on separate lines");
  expect(await readDescription()).toBe("Changed\n\nStill on separate lines");
});
