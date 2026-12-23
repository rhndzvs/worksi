import { expect, test } from "@playwright/test";
import { API_URL } from "./environment";

test("release smoke: auth, applications, career records, documents, exports, and isolation", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const suffix = Date.now();
  const email = `release-${suffix}@example.com`;
  const password = "release-password-456";

  await page.goto("/register");
  await page.getByLabel("Name").fill("Release Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/, { timeout: 15_000 });

  await page.reload();
  await expect(page).toHaveURL(/\/app$/);

  await page.goto("/settings");
  await page.locator("#profile-name").fill("Release Tester Updated");
  await page.locator("#profile-name").press("Tab");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your profile has been updated.")).toBeVisible();

  await page.goto("/app/applications/new");
  await page.getByLabel("Company name").fill("Release Engineering Ltd");
  await page.getByLabel("Job title").fill("Release Verification Engineer");
  await page.getByLabel("Next action").fill("Prepare a follow-up");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page).toHaveURL(/\/app\/applications\/[0-9a-f-]+$/);
  const applicationUrl = page.url();
  await expect(page.getByText("Release Engineering Ltd")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Job title").fill("Release Verification Lead");
  await page.getByLabel("Status").selectOption("interview");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(applicationUrl);
  await expect(page.getByRole("heading", { name: "Release Verification Lead" })).toBeVisible();
  await expect(page.getByText("Interview", { exact: true }).first()).toBeVisible();

  await page.getByText("Status history").scrollIntoViewIfNeeded();
  await expect(page.getByText("Status history")).toBeVisible();

  await page.goto("/app/applications");
  await page.getByPlaceholder("Search title or company").fill("Release Verification");
  await page.getByLabel("Filter by status").selectOption("interview");
  await expect(page.getByText("Release Verification Lead", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Kanban" }).click();
  await expect(page.getByPlaceholder("Search title or company")).toHaveValue(
    "Release Verification",
  );
  await expect(page.getByLabel("Filter by status")).toHaveValue("interview");

  await page.goto(applicationUrl);
  await page.getByRole("button", { name: "Add interview" }).click();
  await page.getByLabel("Title").fill("Technical interview");
  await page.getByLabel("Date and time").fill("2027-01-20T10:30");
  await page.getByRole("button", { name: "Schedule interview" }).click();
  await expect(page.getByText("Technical interview", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Add assessment" }).click();
  await page.getByLabel("Title").fill("Take-home assessment");
  // Scoped to the dialog: its button reads "Saving..." until the last save settles.
  await page
    .getByRole("dialog", { name: "Add assessment" })
    .getByRole("button", { name: "Add assessment" })
    .click();
  await expect(page.getByText("Take-home assessment", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator('input[name="title"]').fill("Prepare interview notes");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Prepare interview notes", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Complete" }).click();
  await expect(page.getByRole("button", { name: "Reopen" })).toBeVisible();

  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByLabel("Full name").fill("Release Recruiter");
  await page.getByLabel("Email").fill("recruiter@example.com");
  await page.getByRole("button", { name: "Create and associate" }).click();
  await expect(page.getByText("Release Recruiter", { exact: true }).first()).toBeVisible();

  await page.goto("/app/documents");
  await page.getByRole("button", { name: "Upload document" }).click();
  await page.getByLabel("Document file").setInputFiles({
    name: "release-resume.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Release verification resume"),
  });
  await page.getByLabel("Title (optional)").fill("Release Resume");
  await page.getByRole("button", { name: "Save document" }).click();
  await expect(page.getByText("Release Resume", { exact: true }).first()).toBeVisible();

  const documentDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).first().click();
  const download = await documentDownload;
  expect(await download.failure()).toBeNull();
  await download.delete();

  await page.goto(applicationUrl);
  await page.getByRole("button", { name: "Add document" }).click();
  const documentSelect = page.getByLabel("Existing document", { exact: true });
  await expect
    .poll(() =>
      documentSelect
        .locator("option")
        .evaluateAll((options) =>
          options.some((option) =>
            option.textContent?.includes("Release Resume"),
          ),
        ),
    )
    .toBe(true);
  const documentOptionValue = await documentSelect
    .locator("option")
    .evaluateAll(
      (options) =>
        (
          options.find((option) =>
            option.textContent?.includes("Release Resume"),
          ) as HTMLOptionElement | undefined
        )?.value,
    );
  expect(documentOptionValue).toBeTruthy();
  await documentSelect.selectOption(documentOptionValue!);
  await page.getByRole("button", { name: "Associate document" }).click();
  await expect(page.getByText("Release Resume", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Remove link", exact: true }).click();
  const removeLinkDialog = page.getByRole("alertdialog", {
    name: "Remove document link?",
  });
  await expect(removeLinkDialog).toBeVisible();
  await removeLinkDialog
    .getByRole("button", { name: "Remove link", exact: true })
    .click();
  await expect(
    page.getByText("No documents associated with this application."),
  ).toBeVisible();

  await page.goto("/app/data-export");
  await expect(
    page.getByRole("heading", { name: "Data export" }),
  ).toBeVisible();
  const exportCheckboxes = page.getByRole("checkbox");
  await expect(exportCheckboxes.first()).toBeVisible();
  const checkboxCount = await exportCheckboxes.count();
  for (let index = checkboxCount - 1; index >= 0; index -= 1) {
    await exportCheckboxes.nth(index).uncheck();
    await page.waitForTimeout(50);
  }
  await page.getByRole("checkbox").nth(0).check();
  await expect
    .poll(async () =>
      page
        .getByRole("checkbox")
        .evaluateAll((checkboxes) =>
          checkboxes.filter(
            (checkbox) => (checkbox as HTMLInputElement).checked,
          ).length,
        ),
    )
    .toBe(1);
  const csvDownloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export selected" }).click();
  const csvDownload = await csvDownloadEvent;
  expect(csvDownload.suggestedFilename()).toMatch(/worksi-applications\.csv$/);
  await csvDownload.delete();

  const zipDownloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export all data" }).click();
  const zipDownload = await zipDownloadEvent;
  expect(zipDownload.suggestedFilename()).toMatch(/\.zip$/);
  await zipDownload.delete();

  await page.goto("/app/documents");
  await page
    .getByRole("button", { name: "More actions for Release Resume" })
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete document" }).click();
  await expect(
    page.getByRole("heading", { name: "No documents yet" }),
  ).toBeVisible();

  const secondContext = await browser.newContext();
  const second = await secondContext.newPage();
  await second.goto("/register");
  await second.getByLabel("Name").fill("Second User");
  await second.getByLabel("Email").fill(`second-${suffix}@example.com`);
  await second.getByLabel("Password", { exact: true }).fill(password);
  await second.getByLabel("Confirm password").fill(password);
  await second.getByRole("button", { name: "Create account" }).click();
  await expect(second).toHaveURL(/\/app$/);
  await second.goto(applicationUrl);
  await expect(second.getByText("Unable to load this application")).toBeVisible();
  await secondContext.close();

  await page.goto(applicationUrl);
  await page.getByRole("button", { name: "Delete", exact: true }).first().click();
  await page.getByRole("button", { name: "Delete application" }).click();
  await expect(page).toHaveURL(/\/app\/applications$/);

  await page
    .getByRole("button", { name: /^Account menu for Release Tester/ })
    .click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page
    .getByRole("alertdialog", { name: "Sign out?" })
    .getByRole("button", { name: "Sign out" })
    .click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);

  await page.goto(`${API_URL}/api/v1/auth/me`);
  await expect(page.locator("body")).not.toContainText('"email"');
});
