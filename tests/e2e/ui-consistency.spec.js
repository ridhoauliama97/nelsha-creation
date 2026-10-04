import { test, expect } from '@playwright/test';

/**
 * Filter-form action buttons must look like the app's primary action.
 *
 * This asserts the *computed* background colour rather than the class name on
 * purpose. A source check would have passed on the original bug: the button did
 * carry a deliberate-looking class list, just the wrong one, and only a browser
 * tells you what actually painted. It also catches the reverse failure — the
 * right class present but overridden by a later rule.
 *
 * `Receivables/Index` and `Payables/Index` are twins: same filter form, same
 * submit action, and both shipped the odd one out in `bg-slate-900`, a dark
 * neutral, on the one screen whose only job is applying a filter. The indigo
 * below is the recipe the other filter forms already use.
 *
 * Hand-run like the rest of this suite — CI has no JS test runner. Needs a
 * seeded database and a server on :8123:
 *
 *     php artisan migrate --seed && php artisan serve --port=8123 &
 *     npx playwright test ui-consistency
 */

const PRIMARY_500 = 'rgb(99, 102, 241)'; // tailwind primary-500, #6366f1
const SLATE_900 = 'rgb(15, 23, 42)'; // the neutral it used to be, #0f172a

const ADMIN = { email: 'admin.nelsha@gmail.com', password: 'password' };

async function login(page) {
    await page.goto('/login');

    // The honeypot must stay empty, or BotGuard blocks with `honeypot_filled`.
    await expect(page.locator('input[name="company_website"]')).toHaveValue('');

    await page.fill('input[type="email"]', ADMIN.email);
    await page.fill('input[type="password"]', ADMIN.password);

    // Not laziness: config('security.bot_guard.min_submit_seconds') is 2, and a
    // faster submit is answered with a 422 that never redirects.
    await page.waitForTimeout(3000);

    await Promise.all([
        // Admins are redirected to the POS screen, not /dashboard.
        page.waitForURL('**/dashboard**', { timeout: 20_000 }),
        page.click('button[type="submit"]'),
    ]);
}

/** The submit button of the filter form — found by its label, not by index. */
async function applyButton(page, path) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');

    const form = page
        .locator('form')
        .filter({ has: page.locator('button[type="submit"]') })
        .filter({ hasText: /Terapkan|Apply/i })
        .first();

    const button = form.locator('button[type="submit"]');
    await expect(button).toBeVisible();

    return button.evaluate((el) => ({
        background: getComputedStyle(el).backgroundColor,
        height: Math.round(el.getBoundingClientRect().height),
    }));
}

test.describe('Filter form apply button', () => {
    test.beforeEach(async ({ page }) => {
        await login(page);
    });

    for (const [name, path] of [
        ['Receivables (Nota Barang)', '/dashboard/receivables'],
        ['Payables (Hutang)', '/dashboard/payables'],
    ]) {
        test(`${name} paints the primary indigo`, async ({ page }) => {
            const { background, height } = await applyButton(page, path);

            expect(background).toBe(PRIMARY_500);
            // Guard the regression specifically, so a revert names its cause.
            expect(background).not.toBe(SLATE_900);

            // The filter controls either side of it are h-11; a shorter button
            // reads as a mistake rather than a choice.
            expect(height).toBeGreaterThanOrEqual(44);
        });
    }
});
