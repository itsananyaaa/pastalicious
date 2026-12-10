import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-360', width: 360, height: 800 },
];

const SCREENSHOT_DIR =
  '/Users/ananyabiju/.gemini/antigravity/brain/7f64561e-6f9f-4d9b-9b85-d988c0524f6a/scratch/qa';

test.describe('PASTALICIOUS Multi-Viewport & E2E Smoke QA', () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly with zero overflow and zero console errors at ${vp.name}`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(String(err)));
      page.on('response', (res) => {
        if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('curtain-loader')).toBeVisible();
      if (vp.name === 'desktop-1440') {
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/00-curtain-loader.png` });
      }
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      const enterBtn = page.getByTestId('curtain-enter-btn');
      if (await enterBtn.isVisible().catch(() => false)) {
        await enterBtn.click();
      }
      await page.getByTestId('curtain-loader').waitFor({ state: 'detached', timeout: 4500 }).catch(() => {});

      const overflowTop = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowTop, `Horizontal overflow at top on ${vp.name}`).toBe(false);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/${vp.name}-01-hero.png` });

      // Scroll through lazy sections so everything mounts cleanly and verify zero overflow at bottom
      const sectionIds = [
        'build-table',
        'art-of-pasta',
        'experience-gallery',
        'pasta-reel',
        'dessert-room',
        'drinks',
        'menu-book',
        'inside-kitchen',
        'atmosphere',
        'offers',
        'reservations',
        'footer',
      ];
      for (const id of sectionIds) {
        await page.locator(`#${id}`).scrollIntoViewIfNeeded();
        await page.waitForTimeout(160);
        if (vp.name === 'desktop-1440' && (id === 'dessert-room' || id === 'drinks' || id === 'offers')) {
          await page.waitForTimeout(150);
          await page.screenshot({ path: `${SCREENSHOT_DIR}/${vp.name}-${id}.png` });
        }
      }

      const overflowBottom = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowBottom, `Horizontal overflow after full scroll on ${vp.name}`).toBe(false);

      await page.locator('#reservations').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/${vp.name}-12-reservations.png` });

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(failedRequests).toEqual([]);
    });
  }

  test('exercises every interactive section end-to-end (Hero -> Build Table -> Menu Book -> Kitchen -> Reservations)', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('curtain-loader')).toBeVisible();
    await page.waitForTimeout(800);
    await expect(page.getByTestId('curtain-loader')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-00-curtain-loader.png` });
    await page.getByTestId('curtain-enter-btn').click();
    await page.getByTestId('curtain-loader').waitFor({ state: 'detached', timeout: 4500 });

    // 1. Hero rotation + Discover Dish modal + Escape restore
    const initialDish = await page.locator('#hero h2').textContent();
    await page.click('button[aria-label="Next signature dish"]');
    await expect(page.locator('#hero h2')).not.toHaveText(initialDish ?? '');
    await page.click('button:has-text("Discover the dish")');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.click('button:has-text("Add to my table")');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // 2. Build Your Own Pasta Table + reload persistence + 8-plate symmetric visual check
    await page.locator('#build-table').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('preorder-total')).not.toHaveText('₹0');
    await page.reload({ waitUntil: 'networkidle' });
    const enterAfterReload = page.getByTestId('curtain-enter-btn');
    if (await enterAfterReload.isVisible().catch(() => false)) {
      await enterAfterReload.click();
    }
    await page.getByTestId('curtain-loader').waitFor({ state: 'detached', timeout: 4500 }).catch(() => {});
    await page.locator('#build-table').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('preorder-total')).not.toHaveText('₹0');

    const addBtns = page.locator('#build-table button:has-text("Add"):visible');
    for (let i = 0; i < 2; i++) {
      const btn = addBtns.first();
      if (await btn.count()) await btn.click();
    }
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-build-table-3dishes.png` });

    for (let i = 0; i < 5; i++) {
      const btn = addBtns.first();
      if (await btn.count()) await btn.click();
    }
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-build-table-8dishes.png` });

    // 3. Experience Gallery strip focus/click
    await page.locator('#experience-gallery').scrollIntoViewIfNeeded();
    const secondStrip = page.locator('#experience-gallery button[aria-expanded]').nth(1);
    await secondStrip.click();
    await expect(secondStrip).toHaveAttribute('aria-expanded', 'true');

    // 4. Menu Book closed single-cover landing + chapter jump & accessible list toggle
    await page.locator('#menu-book').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('menu-book-stage')).toHaveAttribute('data-book-open', 'false');
    await expect(page.getByTestId('menu-book-cover')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-menu-book.png` });
    await page.locator('#menu-book button[role="tab"]:has-text("Antipasti")').click();
    await expect(page.getByTestId('menu-book-stage')).toHaveAttribute('data-book-open', 'true', {
      timeout: 3000,
    });
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-menu-book-open.png` });
    await page.locator('#menu-book button[role="tab"]:has-text("Dolci")').click();
    await page.waitForTimeout(250);
    await page.click('button:has-text("Open menu list")');
    await expect(page.locator('#accessible-menu-list')).toBeVisible();

    // 5. Inside the Kitchen slider keyboard operation
    await page.locator('#inside-kitchen').scrollIntoViewIfNeeded();
    const slider = page.locator('#inside-kitchen [role="slider"]');
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    const val = await slider.getAttribute('aria-valuenow');
    expect(Number(val)).toBeGreaterThan(50);

    // 6. Offers -> preselect in Reservations
    await page.locator('#offers').scrollIntoViewIfNeeded();
    await page.locator('#offers button:has-text("Request this experience")').first().click();
    await page.waitForTimeout(300);

    // 7. Reservations validation -> requires policy & age consent -> valid submission -> honest request_received
    await page.locator('#reservations').scrollIntoViewIfNeeded();
    await page.click('button:has-text("Send reservation request")');
    await expect(page.locator('#reservations [role="alert"]').first()).toBeVisible();

    await page.fill('#res-name', 'Ananya Rao');
    await page.fill('#res-phone', '+91 9876543210');
    await page.fill('#res-email', 'ananya@example.com');
    await page.click('button:has-text("Send reservation request")');
    // Unchecked consents must block submission
    await expect(page.locator('#res-accept-policies-error')).toBeVisible();
    await expect(page.locator('#res-confirm-age-error')).toBeVisible();

    await page.check('#res-remind-30');
    await page.check('#res-remind-15');
    await page.check('#res-accept-policies');
    await page.check('#res-confirm-age');
    await page.click('button:has-text("Send reservation request")');

    const successRegion = page.locator('#reservations [role="status"]');
    await expect(successRegion).toBeVisible({ timeout: 5000 });
    await expect(successRegion).toContainText(
      'Your reservation request has been received. The restaurant will confirm with you directly.',
    );
    await expect(page.getByTestId('scheduled-sms-summary')).toContainText('18:45 IST');
    await expect(page.getByTestId('scheduled-sms-summary')).toContainText('19:00 IST');
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-12-confirmation-ticket.png` });

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-testid="download-ticket-pdf-btn"]'),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/^pastalicious-ticket-REQ-[A-Z0-9]+\.pdf$/);
    const savedPdfPath = `${SCREENSHOT_DIR}/sample-ticket.pdf`;
    await pdfDownload.saveAs(savedPdfPath);

    // 8. Cookie Consent Banner, Legal Hub Dialog & Data Deletion Control
    await expect(page.getByTestId('cookie-consent-banner')).toBeVisible();
    await page.click('[data-testid="cookie-accept-btn"]');
    await expect(page.getByTestId('cookie-consent-banner')).toBeHidden();

    await page.locator('#footer').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-13-footer.png` });
    await page.click('[data-testid="footer-delete-data-btn"]');
    await expect(page.getByTestId('legal-hub-dialog')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/desktop-1440-legal-dialog.png` });
    await page.click('[data-testid="delete-all-user-data-btn"]');
    await expect(page.getByTestId('data-deleted-confirmation')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('legal-hub-dialog')).toBeHidden();
    await expect(page.getByTestId('cookie-consent-banner')).toBeVisible();
    await page.click('[data-testid="cookie-reject-btn"]');
    await expect(page.getByTestId('cookie-consent-banner')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
