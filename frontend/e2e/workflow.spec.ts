import { expect, test } from "@playwright/test";

test.describe("KaamKiBaat End-to-End Worker & Employer Workflows", () => {
  test("full 13-step Hindi worker -> employer -> worker workflow and mobile layout checks", async ({
    page,
  }) => {
    const uniqueTitle = `E2E Tile Mason ${Date.now()}`;

    // 1. Open app at 390px mobile viewport
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    // 2. Onboarding Welcome -> Select Hindi -> Enter Worker mode
    await page.getByRole("button", { name: /शुरू करें|Get Started|सुरू करा/i }).click();
    await page.getByRole("radio", { name: /हिन्दी/i }).click();
    await page.getByRole("button", { name: /आगे बढ़ें|Continue/i }).click();
    await page.getByRole("button", { name: /मुझे काम चाहिए/i }).click();

    await expect(page).toHaveURL(/\/worker$/);
    await expect(page.getByText("आपको क्या काम चाहिए?")).toBeVisible();

    // Check zero horizontal overflow on 320px, 360px, 390px, 430px, 768px, 1280px
    for (const width of [320, 360, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow detected at ${width}px`).toBe(false);
    }
    await page.setViewportSize({ width: 390, height: 844 });

    // 3. Search for construction jobs in Hindi
    await page.getByPlaceholder(/काम, शहर या मजदूरी/i).fill("मुझे पुणे में मजदूरी का काम चाहिए");
    await page.getByRole("button", { name: /काम खोजें/i }).click();

    await expect(page).toHaveURL(/\/worker\/jobs/);
    await expect(page.getByText("Construction Helper").first()).toBeVisible();

    // 4. Open first job & apply successfully
    await page.getByText("Construction Helper").first().click();
    await expect(page).toHaveURL(/\/worker\/jobs\/\d+/);
    await page.getByRole("button", { name: /आवेदन करें/i }).click();
    await page.getByLabel(/आपका नाम/i).fill("रमेश पाटिल");
    await page.getByRole("button", { name: /आवेदन भेजें/i }).click();
    await expect(page.getByText(/आवेदन सफल रहा/i).first()).toBeVisible();

    // 5. Switch to Employer mode from Profile
    await page.goto("/worker/profile");
    await page.getByRole("button", { name: /नियोक्ता मोड में जाएं/i }).click();
    await expect(page).toHaveURL(/\/employer$/);

    // 6. Create a new job via Voice/Manual review form
    await page.goto("/employer/post?mode=manual");
    await page.getByLabel(/Job Title/i).fill(uniqueTitle);
    await page.getByLabel(/Wage Amount/i).fill("920");
    await page.getByLabel(/Vacancies/i).fill("2");
    await page.getByLabel(/Job Description/i).fill("Bathroom and kitchen tile fitting in Pune");
    await page.getByRole("button", { name: /काम प्रकाशित करें/i }).click();

    await expect(page).toHaveURL(/\/employer\/jobs/);
    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // 7. Return to Worker mode -> Find newly created job -> Apply
    await page.goto("/employer/profile");
    await page.getByRole("button", { name: /कामगार मोड में जाएं/i }).click();
    await expect(page).toHaveURL(/\/worker$/);

    await page.goto(`/worker/jobs?search=${encodeURIComponent(uniqueTitle)}`);
    await expect(page.getByText(uniqueTitle)).toBeVisible();
    await page.getByText(uniqueTitle).click();

    await page.getByRole("button", { name: /आवेदन करें/i }).click();
    await page.getByRole("button", { name: /आवेदन भेजें/i }).click();
    await expect(page.getByText(/आवेदन सफल रहा/i).first()).toBeVisible();

    // 8. Switch back to Employer -> Accept the application
    await page.goto("/worker/profile");
    await page.getByRole("button", { name: /नियोक्ता मोड में जाएं/i }).click();
    await page.goto("/employer/applicants");
    await expect(page.locator("article", { hasText: uniqueTitle }).first()).toBeVisible();
    await page.getByRole("button", { name: /स्वीकार करें/i }).first().click();

    // 9. Switch back to Worker -> Confirm application status updated to Accepted (स्वीकृत)
    await page.goto("/employer/profile");
    await page.getByRole("button", { name: /कामगार मोड में जाएं/i }).click();
    await page.goto("/worker/applications");
    await expect(page.getByText(uniqueTitle)).toBeVisible();
    await expect(page.getByText(/स्वीकृत/).first()).toBeVisible();
  });
});
