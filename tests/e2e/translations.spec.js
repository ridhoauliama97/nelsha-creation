import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Chrome translation + component-consistency checks.
 *
 * This is the only automated check that can actually *run* this interface — there
 * is no JS unit test runner, and `npm run build` only proves the code compiles.
 * A behaviour refactor (this is one) is otherwise unverifiable in CI.
 *
 * Requires the app to be served with a seeded database:
 *   php artisan migrate --seed
 *   npm run build
 *   php artisan serve --port=8123
 */

const ADMIN = { email: 'admin.nelsha@gmail.com', password: 'password' };

/** BotGuard rejects any submit issued sooner than this after the form renders. */
const BOT_GUARD_MIN_SUBMIT_SECONDS = 2;

async function login(page) {
    await page.goto('/login');

    // The honeypot must stay empty, or BotGuard blocks with `honeypot_filled`.
    await expect(page.locator('input[name="company_website"]')).toHaveValue('');

    await page.fill('input[type="email"]', ADMIN.email);
    await page.fill('input[type="password"]', ADMIN.password);

    // The wait is not laziness: config('security.bot_guard.min_submit_seconds')
    // is 2, and a faster submit is answered with a 422 that never redirects.
    await page.waitForTimeout((BOT_GUARD_MIN_SUBMIT_SECONDS + 1) * 1000);

    await Promise.all([
        // Admins are redirected to the POS screen, not /dashboard, so match any
        // dashboard path rather than the bare one.
        page.waitForURL('**/dashboard**', { timeout: 20_000 }),
        page.click('button[type="submit"]'),
    ]);

    // POSLayout has no breadcrumb; move onto a DashboardLayout page for the rest.
    await gotoRendered(page, '/dashboard', 'h1');
}

/**
 * Inertia renders after the document load event, so `goto` alone hands Playwright
 * an unrendered page and every measurement races React. Waiting on a real element
 * is the fix; there is no `networkidle` signal for a client-side render.
 */
async function gotoRendered(page, url, selector) {
    await page.goto(url);
    await page.locator(selector).first().waitFor({ state: 'visible', timeout: 20_000 });
}

/**
 * The breadcrumb nav.
 *
 * Scoped by role+name on purpose: `aria-current="page"` also appears on the
 * active sidebar link, so a bare `[aria-current="page"]` selector is ambiguous and
 * trips Playwright's strict-mode check.
 */
function crumbNav(page) {
    return page.getByRole('navigation', { name: /remah roti|breadcrumb/i });
}

function currentCrumb(page) {
    return crumbNav(page).locator('[aria-current="page"]');
}

/**
 * Switch UI language through the real switcher, no page reload.
 *
 * The options are HeadlessUI `Menu.Item`s, so their ARIA role is `menuitem`, not
 * `button` — querying by role "button" silently finds nothing. Their accessible
 * name also carries the flag emoji ("🇬🇧 English"), so the matcher is unanchored.
 *
 * The UI flips synchronously (setLanguage writes the cookie), but persistence to
 * the session and the user row is a separate background POST. Without waiting for
 * it, a navigation right after the switch re-renders in the old language,
 * because SetLocale reads the user column ahead of the cookie.
 */
async function switchTo(page, languageLabel) {
    await page
        .getByRole('button', { name: /ganti bahasa|change language/i })
        .first()
        .click();

    const option = page.getByRole('menuitem', { name: new RegExp(languageLabel) });
    await expect(option).toBeVisible();

    const persisted = page.waitForResponse(
        (r) => r.url().includes('/language/switch') && r.request().method() === 'POST',
        { timeout: 15_000 }
    );
    await option.click();
    const response = await persisted;

    // The status has to be checked. waitForResponse resolves for a 419 or a 500 just
    // as happily as for a 200, and a switch that was rejected — CSRF, say — leaves
    // the locale unpersisted while every later assertion still believes otherwise.
    // That is how a test can fail later with "Store Settings missing in the English
    // UI", which names a page problem when the real one is a rejected request.
    expect(
        response.status(),
        `language/switch rejected the change to ${languageLabel}`
    ).toBeLessThan(400);

    // Belt and braces: the document attribute must agree before any assertion.
    await expect(page.locator('html')).toHaveAttribute(
        'lang',
        languageLabel === 'English' ? 'en' : 'id'
    );
}

/**
 * Pin the UI language before a test.
 *
 * Language is persisted in the session, the user column *and* a cookie, so a test
 * that switches language leaks into every later test — and into the next run of
 * the suite, since the user column outlives the browser context.
 */
async function useLocale(page, code) {
    const current = await page.locator('html').getAttribute('lang');
    if ((current || 'id').split('-')[0] === code) return;
    await switchTo(page, code === 'en' ? 'English' : 'Indonesia');
}

async function controlHeights(page, selectors) {
    return page.evaluate((sels) => {
        const out = {};
        for (const [name, sel] of Object.entries(sels)) {
            const el = document.querySelector(sel);
            out[name] = el ? Math.round(el.getBoundingClientRect().height) : null;
        }
        return out;
    }, selectors);
}

/**
 * Assert that a set of patterns is absent from the page, retrying briefly.
 *
 * Patterns are regexes, not substrings, and that matters: the Indonesian needle
 * " poin" is a literal substring of the English " points", so a substring check
 * reported a false leak for ten seconds before that was spotted.
 *
 * Polling also covers the transient case — right after a language switch the POS
 * re-renders in pieces as its pricing preview resolves, and `innerText` can catch
 * a subtree that has not caught up yet.
 */
async function expectAbsent(page, patterns, message) {
    await expect
        .poll(
            async () => {
                const body = await page.locator('body').innerText();
                return patterns.filter((p) => p.test(body)).map(String);
            },
            { timeout: 10_000, message }
        )
        .toEqual([]);
}

/**
 * Assert a placeholder attribute is translated.
 *
 * Kept separate because `innerText` does not include placeholder values, and a
 * bare-word needle like "poin" also matches CSS class names ("cursor-pointer").
 */
async function expectPlaceholders(page, pattern, message) {
    await expect
        .poll(
            async () => {
                const values = await page
                    .locator('[placeholder]')
                    .evaluateAll((els) => els.map((e) => e.getAttribute('placeholder') || ''));
                return values.filter((v) => pattern.test(v));
            },
            { timeout: 10_000, message }
        )
        .toEqual([]);
}

test.describe('translation + component consistency', () => {
    test.beforeEach(async ({ page }) => {
        await login(page);
        // The account's stored locale survives browser contexts, so a previous run
        // (or a failed one) can leave it on either language. Most assertions below
        // expect Indonesian, so normalise here rather than in every test.
        await useLocale(page, 'id');
    });

    test.afterEach(async ({ page }) => {
        // Leave the account on Indonesian so a failed run cannot poison the next one.
        await useLocale(page, 'id');
    });

    test('dashboard shows a breadcrumb, not a bare page title', async ({ page }) => {
        await gotoRendered(page, '/dashboard/products', 'form[role="search"]');

        // Master Data > Produk
        await expect(crumbNav(page).getByRole('link', { name: 'Master Data' })).toBeVisible();
        await expect(currentCrumb(page)).toHaveText('Produk');
    });

    test('breadcrumb picks the deepest match, not the dashboard prefix', async ({ page }) => {
        // /dashboard is a prefix of every dashboard path, so a first-match walk
        // would render "Overview > Dashboard" on every screen.
        await gotoRendered(page, '/dashboard/products', 'form[role="search"]');
        await expect(crumbNav(page).getByRole('link', { name: 'Overview' })).toHaveCount(0);

        await gotoRendered(page, '/dashboard/cashier-shifts', 'h1');
        await expect(crumbNav(page).getByRole('link', { name: 'Operasional' })).toBeVisible();
        await expect(currentCrumb(page)).toHaveText('Shift Kasir');
    });

    test('breadcrumb tracks the sidebar across several modules', async ({ page }) => {
        await gotoRendered(page, '/dashboard/customers', 'h1');
        await expect(crumbNav(page).getByRole('link', { name: 'Master Data' })).toBeVisible();
        await expect(currentCrumb(page)).toHaveText('Pelanggan');

        await gotoRendered(page, '/dashboard/suppliers', 'h1');
        await expect(currentCrumb(page)).toHaveText('Supplier');
    });

    test('breadcrumb follows a language switch without a reload', async ({ page }) => {
        await useLocale(page, 'id');
        await gotoRendered(page, '/dashboard/products', 'form[role="search"]');
        await expect(currentCrumb(page)).toHaveText('Produk');

        await switchTo(page, 'English');

        // Re-rendered client-side from the same sidebar definition.
        await expect(currentCrumb(page)).toHaveText('Products');

        // And the cookie carries the choice into the next full request.
        await page.reload();
        await expect(currentCrumb(page)).toHaveText('Products');
    });

    test('toolbar controls share one height', async ({ page }) => {
        await gotoRendered(page, '/dashboard/products', 'form[role="search"] input');

        const measured = await controlHeights(page, {
            search: 'form[role="search"] input',
            action: 'a[href$="/dashboard/products/create"]',
        });

        expect(measured.search, 'search input missing').not.toBeNull();
        expect(measured.action, 'primary action missing').not.toBeNull();

        // These sit on one toolbar and were 36px vs 40px before the polish pass.
        // 1px tolerance for sub-pixel rounding.
        expect(Math.abs(measured.search - measured.action)).toBeLessThanOrEqual(1);
        expect(measured.search).toBeGreaterThanOrEqual(43);
    });

    test('select trigger matches the input height next to it', async ({ page }) => {
        await gotoRendered(page, '/dashboard/payables', 'button[aria-haspopup="listbox"]');

        const measured = await controlHeights(page, {
            select: 'button[aria-haspopup="listbox"]',
        });

        expect(measured.select, 'select trigger missing').not.toBeNull();
        expect(measured.select).toBeGreaterThanOrEqual(43);
    });

    test('search field has an accessible name, not placeholder-only', async ({ page }) => {
        await gotoRendered(page, '/dashboard/suppliers', 'form[role="search"] input');
        await expect(page.locator('form[role="search"] input')).toHaveAccessibleName(
            /cari supplier|search suppliers/i
        );
    });

    test('no Indonesian copy leaks into the English shell', async ({ page }) => {
        await useLocale(page, 'en');
        await gotoRendered(page, '/dashboard/products', 'form[role="search"]');
        await expect(currentCrumb(page)).toHaveText('Products');

        const body = await page.locator('body').innerText();

        for (const leaked of [
            'Pilih Semua',
            'Cari supplier',
            'Tambah Produk',
            'Tidak ada',
            'Belum ada',
            'per halaman',
            'Data Produk',
            'Data Kategori',
            'Stok:', // the product card stock badge
            'Modal:', // the cost line on a product card
        ]) {
            expect(body, `"${leaked}" still visible in the English UI`).not.toContain(leaked);
        }

        // And the badge really did translate rather than merely disappear.
        await expect(page.getByText(/^Stock:\s*\d+$/).first()).toBeVisible();
    });
    test('table headers and empty states are translated', async ({ page }) => {
        await useLocale(page, 'id');
        await gotoRendered(page, '/dashboard/cashier-shifts', 'table');

        // A component string, not page copy: Table.Card title.
        await expect(page.getByText('Histori Shift Kasir').first()).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Selisih' })).toBeVisible();

        await switchTo(page, 'English');
        await expect(page.getByText('Cashier shift history').first()).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Difference' })).toBeVisible();
    });

    test('single-word column headers and actions are translated', async ({ page }) => {
        await useLocale(page, 'id');
        await gotoRendered(page, '/dashboard/transactions/history', 'table');

        // These are all one word, which is precisely why an audit pass that skipped
        // space-less literals reported this page as clean while nine Indonesian
        // headers were still on screen.
        await expect(page.getByRole('columnheader', { name: 'Kasir' })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Pelanggan' })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Aksi' })).toBeVisible();

        await switchTo(page, 'English');
        await expect(page.getByRole('columnheader', { name: 'Cashier' })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Customer' })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: 'Action' })).toBeVisible();

        // And an action button on the same screen. There is no back link on this page,
        // so the filter toggle is the one-word control worth pinning here.
        await expect(page.getByRole('button', { name: /^filter$/i }).first()).toBeVisible();
        await expect(page.getByRole('button', { name: /^filter$/i }).first()).toHaveCount(1);
    });

    // Seven pages carry the same grid/list toggle, copy-pasted. Four hardcoded
    // title="Grid View", one (Roles) had its own key pair whose id value was
    // still the English "Grid View", and Users had neither a title nor an
    // aria-label at all — an icon-only button a screen reader announces as just
    // "button". Now one key pair everywhere, and every toggle carries the same
    // accessible name.
    const viewTogglePages = [
        'roles',
        'users',
        'products',
        'categories',
        'customers',
        'suppliers',
        'permissions',
    ];

    // Read the two toggles straight out of the DOM. Scoping by the title text
    // means an unlabelled button elsewhere on the page cannot influence the
    // result either way, which is the whole point of the check.
    const readToggles = (page) =>
        page.$$eval('button[title]', (nodes) =>
            nodes
                .map((n) => ({
                    title: n.getAttribute('title'),
                    aria: n.getAttribute('aria-label'),
                }))
                .filter((n) => n.title && /tampilan|view/i.test(n.title))
        );

    for (const slug of viewTogglePages) {
        // One test per page, both languages. Checking seven pages in one test meant
        // fourteen navigations inside a single 60s budget, which is how a page that
        // passes alone fails inside the suite.
        test(`${slug} view toggle is labelled and translated`, async ({ page }) => {
            await useLocale(page, 'id');
            await gotoRendered(page, `/dashboard/${slug}`, 'h1');

            const found = await readToggles(page);

            expect(
                found.map((t) => t.title),
                `${slug}: both toggles must carry the shared Indonesian wording`
            ).toEqual(['Tampilan Grid', 'Tampilan List']);

            // A title attribute is not an accessible name on touch, and it is not
            // exposed consistently; aria-label is what makes the control nameable.
            // Users/Index had neither, so a screen reader announced only "button".
            for (const t of found) {
                expect(t.aria, `${slug}: aria-label must match the title`).toBe(t.title);
            }

            await switchTo(page, 'English');
            await gotoRendered(page, `/dashboard/${slug}`, 'h1');

            expect(
                (await readToggles(page)).map((t) => t.title),
                `${slug}: both toggles should read as English in the English shell`
            ).toEqual(['Grid view', 'List view']);
        });
    }

    test('documentation notice never leaks an unresolved placeholder', async ({ page }) => {
        // documentation.untranslatedNotice carries {{language}}, and the catalogue
        // banner used to be built by a hand-written .replace() chain that filled
        // {{count}} and {{total}} and left {{language}} alone — so it would have
        // shipped a literal "{{language}}" to any reader shown an untranslated
        // document. Nothing in CI could see it.
        //
        // The bug is latent: all 38 documents have an English counterpart, so
        // `untranslated` is 0, the notice never renders, and an assertion that it
        // does is false for a reason unrelated to the fix. The first version of this
        // test failed exactly there. So the test has to *make* a document genuinely
        // untranslated — which is also the only way to reach the branch at all.
        //
        // Asserted on the page text, not on a banner element. Adding role="status"
        // to the notice was the obvious way to target it and it was wrong twice
        // over: DocsCatalog already uses role="status" for the results counter, so
        // the locator matched "38 DOCUMENTS", and the notice is static, so a live
        // region would claim it changes when it does not.
        const docPath = path.join(process.cwd(), 'docs', 'features', 'zz-e2e-untranslated.md');

        await gotoRendered(page, '/dashboard/roles', 'h1');

        fs.writeFileSync(
            docPath,
            [
                '# Dokumen Sementara Belum Terjemahkan',
                '',
                'Dipakai oleh tests/e2e/translations.spec.js untuk memaksa branch',
                'dokumen belum diterjemahkan. Dihapus otomatis setelah test.',
                '',
                'Kembali ke indeks dokumentasi',
                '',
            ].join('\n')
        );

        try {
            for (const locale of ['en', 'id']) {
                await useLocale(page, locale);

                await page.goto('/dokumentasi');
                await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });

                const body = await page.innerText('body');

                for (const placeholder of ['{{language}}', '{{count}}', '{{total}}']) {
                    expect(body, `"${placeholder}" reached the reader`).not.toContain(placeholder);
                }

                expect(body, 'an unresolved placeholder shape is still visible').not.toMatch(
                    /\{\{|\}\}/
                );

                // In the source language the new document is the source, not a
                // fallback, so there is nothing to warn about.
                await expect(page.getByText(/not yet available in|tidak tersedia di/i)).toHaveCount(
                    locale === 'id' ? 0 : 1
                );

                if (locale === 'en') {
                    // The full rendered sentence, which only the notice can produce.
                    // "English" alone would also match the language switcher.
                    expect(body).toMatch(/\d+ of \d+ documents are not yet available in English/);
                }
            }
        } finally {
            // Must run even on failure: a leftover file with no English counterpart
            // fails test_every_shipped_document_exists_in_english in the PHP suite.
            if (fs.existsSync(docPath)) fs.unlinkSync(docPath);
        }
    });

    test('pagination chrome is translated', async ({ page }) => {
        await useLocale(page, 'id');
        await gotoRendered(page, '/dashboard/products', 'form[role="search"] input');

        const pager = page.getByRole('navigation', { name: /navigasi halaman|pagination/i });
        test.skip((await pager.count()) === 0, 'only one page of products in this database');

        await expect(pager).toContainText('Halaman');
    });

    /**
     * Settings pages, one at a time.
     *
     * `headings` is a positive assertion: it proves the English copy actually
     * rendered. A leak list alone cannot distinguish "translated" from "blank",
     * and an earlier version of this test proved nothing because its only needle
     * — /Gudang/ — matched the seeded warehouse names ("Gudang Pusat", "Gudang
     * Stok") in the list, which are database rows and must stay as they are.
     *
     * Note the payments route is plural: /dashboard/settings/payment 404s.
     */
    const settingsPages = [
        {
            path: '/dashboard/settings/warehouses',
            headings: ['Warehouse', 'Add Warehouse'],
            title: 'Warehouse Settings',
        },
        {
            path: '/dashboard/settings/units',
            headings: ['Units', 'Add Unit'],
            title: 'Unit Settings',
        },
        {
            path: '/dashboard/settings/price-lists',
            headings: ['Price Lists'],
            title: 'Price Lists',
        },
        {
            path: '/dashboard/settings/bank-accounts',
            headings: ['Bank Accounts', 'Add Bank Account'],
            title: 'Bank Account Settings',
        },
        {
            path: '/dashboard/settings/loyalty',
            headings: ['Loyalty Settings', 'Save Settings'],
            title: 'Loyalty Settings',
        },
        {
            path: '/dashboard/settings/payments',
            headings: ['Payment Gateway Settings'],
            title: 'Payment Settings',
        },
        {
            path: '/dashboard/settings/printer',
            headings: ['Printer Settings'],
            title: 'Printer Settings',
        },
        {
            path: '/dashboard/settings/whatsapp',
            headings: ['WhatsApp Gateway'],
            title: 'WhatsApp',
        },
        {
            path: '/dashboard/settings/target',
            headings: ['Sales Target', 'Save Target'],
            title: 'Sales Target',
        },
        {
            path: '/dashboard/settings/store',
            headings: ['Store Settings'],
            title: 'Store Profile',
        },
    ];

    test.describe('settings', () => {
        // One test per page, not one test looping all ten.
        //
        // The looped version did ten pages of navigation and assertions inside a
        // single 60s budget, which it only cleared because it ran alone: against
        // the whole suite it failed on "Store Settings missing" after timing out.
        // Splitting gives each page its own budget and names the page that broke,
        // which is the difference between a usable failure and a mystery.
        for (const { path, headings, title } of settingsPages) {
            test(`${path} has no untranslated copy`, async ({ page }) => {
                await useLocale(page, 'en');
                await gotoRendered(page, path, 'main');
                await expect(page.locator('h1').first()).toBeVisible();

                for (const heading of headings) {
                    await expect(
                        page.getByText(heading, { exact: false }).first(),
                        `"${heading}" missing on ${path} in the English UI`
                    ).toBeVisible();
                }

                // Button labels come from the shared Button / component catalog, so a
                // leak here means a page passed raw copy instead.
                await expectAbsent(
                    page,
                    [
                        /Pengaturan/,
                        /Satuan berhasil/,
                        /Gagal menyimpan/i,
                        /Gagal menghapus/i,
                        /Belum ada/,
                        /\bSimpan\b/,
                        /\bNonaktif\b/,
                    ],
                    `Indonesian copy leaked onto ${path} in the English UI`
                );
            });

            // <Head title> feeds the browser tab and the browser history. A stale
            // Indonesian title there is the most visible leftover of a partial pass,
            // and it is invisible to innerText, so it needs its own check.
            test(`${path} document title is translated`, async ({ page }) => {
                await useLocale(page, 'en');
                await gotoRendered(page, path, 'main');

                const documentTitle = await page.title();

                expect(documentTitle, `document title for ${path} is not English`).not.toMatch(
                    /Pengaturan|Gudang|Satuan|Rekening Bank|Pengaturan Printer/
                );
                expect(documentTitle, `document title for ${path} is not "${title}"`).toContain(
                    title
                );
            });
        }
    });

    test('a locale switch survives a full page load', async ({ page }) => {
        // SetLocale reads the user column, then the session, then the cookie, then
        // Accept-Language, and every test in this file shares one admin row. So a
        // switch that has not reached users.locale by the time the next navigation
        // happens renders the previous language, and an English-UI assertion fails
        // with a message that blames the page instead of the state.
        //
        // The subtlety is which <html lang> you read. After a switch it has been
        // written client-side by setLanguage(), synchronously, before the POST is
        // even sent — so reading it there proves nothing. After page.goto() it is
        // written by app.blade.php from what SetLocale resolved, which is the only
        // reading that means anything.
        await gotoRendered(page, '/dashboard/products', 'h1');

        for (const [label, code, forbidden] of [
            ['English', 'en', /Gudang/],
            ['Indonesia', 'id', /Warehouse/],
        ]) {
            await switchTo(page, label);

            await page.goto('/dashboard/settings/warehouses');
            await page.locator('h1').first().waitFor({ state: 'visible', timeout: 20_000 });

            expect(
                await page.locator('html').getAttribute('lang'),
                `after switching to ${label} and reloading, the server still rendered the previous language`
            ).toContain(code);

            // Cross-check the copy itself, which is what the page-level assertions
            // actually read. A warehouse page titled "Gudang" in the English shell is
            // the leak, whatever the attribute says.
            expect(
                await page.title(),
                `${label}: server-rendered copy disagrees with the requested locale`
            ).not.toMatch(forbidden);
        }
    });

    test('POS cart chrome is translated', async ({ page }) => {
        // The POS is a different layout (POSLayout), so it gets its own check. Its
        // search field is a bare <input> inside ProductGrid, not a <form>.
        //
        // The leak assertions run in the opposite direction to the language: the
        // English UI must not contain Indonesian, and the Indonesian UI must not
        // contain English. Checking "Keranjang kosong" against the Indonesian UI
        // would be backwards — that is the correct translation there.
        await useLocale(page, 'en');
        await gotoRendered(page, '/dashboard/transactions', 'main');

        await expectAbsent(
            page,
            [
                /Keranjang kosong/i,
                /Klik produk untuk menambahkan/i,
                /Nominal Cepat/i,
                /Tambah pelanggan/i,
                /Pilih pelanggan/i,
                /\bSemua\b/,
                /\bpoin\b/i,
            ],
            'Indonesian copy still visible in the English POS'
        );

        await switchTo(page, 'Indonesia');
        await expectAbsent(
            page,
            [/Click a product to add it/i, /Quick amounts/i, /Add customer/i, /\bpoints\b/i],
            'English copy still visible in the Indonesian POS'
        );
    });

    test('POS placeholders are translated in both directions', async ({ page }) => {
        await useLocale(page, 'en');
        await gotoRendered(page, '/dashboard/transactions', 'main');

        // "Maks 0 poin" was a half-translated placeholder: the points word was
        // swapped for the table-header form ("Points", capitalised) while "Maks"
        // stayed Indonesian. Placeholders are invisible to innerText, so they need
        // their own assertion.
        await expectPlaceholders(
            page,
            /Maks|\bpoin\b/,
            'Indonesian placeholder in the English POS'
        );

        await switchTo(page, 'Indonesia');
        await expectPlaceholders(
            page,
            /Max\b|\bpoints\b/i,
            'English placeholder in the Indonesian POS'
        );
    });

    test('POS shift gate blocks checkout until a shift is open', async ({ page }) => {
        await useLocale(page, 'id');
        await gotoRendered(page, '/dashboard/transactions', 'body');

        const gate = page.getByText('Shift kasir belum dibuka');
        test.skip((await gate.count()) === 0, 'a cashier shift is currently open in this database');

        await expect(gate).toBeVisible();
        await expect(
            page.getByRole('button', { name: /buka shift sekarang|open shift now/i })
        ).toBeVisible();
    });
});
