import { useEffect, useRef, useState } from "react";
import { Head } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import {
    IconShoppingCart,
    IconBuildingWarehouse,
    IconTruckDelivery,
    IconReportMoney,
    IconUsers,
    IconChartBar,
    IconShieldLock,
    IconCreditCard,
    IconCheck,
    IconArrowRight,
    IconQrcode,
    IconApi,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/ridhoauliama97/Nelsha Creations";

/**
 * The module catalogue, as icons plus translation keys.
 *
 * The copy itself lives in locales/{id,en}.json under public.features.*, so the
 * two lists here can never drift apart — which is what happens the moment a
 * feature's bullet points are edited in one language and not the other.
 */
const MODULE_KEYS = [
    { key: "pos", icon: IconShoppingCart, screenshot: "/screenshots/02-pos-checkout.png" },
    {
        key: "inventory",
        icon: IconBuildingWarehouse,
        screenshot: "/screenshots/07-warehouses.png",
    },
    {
        key: "purchasing",
        icon: IconTruckDelivery,
        screenshot: "/screenshots/09-purchase-orders.png",
    },
    { key: "finance", icon: IconReportMoney, screenshot: "/screenshots/12-receivables.png" },
    { key: "crm", icon: IconUsers, screenshot: "/screenshots/19-members.png" },
    { key: "reports", icon: IconChartBar, screenshot: "/screenshots/15-sales-report.png" },
    {
        key: "admin",
        icon: IconShieldLock,
        screenshot: "/screenshots/31-audit-logs.png",
    },
    {
        key: "payments",
        icon: IconCreditCard,
        screenshot: "/screenshots/24-payment-settings.png",
    },
    { key: "dineIn", icon: IconQrcode, screenshot: "/screenshots/01-dashboard.png" },
    { key: "api", icon: IconApi, screenshot: "/screenshots/01-dashboard.png" },
];

/** Feature bullet counts, so the translations can drop or add a line safely. */
const FEATURE_COUNT = {
    pos: 9,
    inventory: 9,
    purchasing: 5,
    finance: 5,
    crm: 7,
    reports: 6,
    admin: 6,
    payments: 6,
    dineIn: 6,
    api: 5,
};

/**
 * Anchor id for a module.
 *
 * Derived once and used for both the pill's href and the section's id. They were
 * built inline in two places before, which is the shape of a link that silently
 * stops working when only one of them is edited.
 */
const slugFor = (key) => `modul-${key}`;

/**
 * Whether this reader asked for motion to be reduced.
 *
 * Read at click time rather than once on mount: the preference can change while
 * the tab is open, and caching it would keep animating at someone who turned it
 * on.
 */
const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;


export default function Features() {
    const { t } = useTranslation();
    const [activeSlug, setActiveSlug] = useState(null);
    const visibleRef = useRef(new Set());

    // `t` is a hook, so the catalogue is built here rather than at module scope.
    // Ten small objects on a page rendered once per visit — nothing measurable.
    const modules = MODULE_KEYS.map((mod) => ({
        ...mod,
        slug: slugFor(mod.key),
        title: t(`public.features.module.${mod.key}.title`),
        desc: t(`public.features.module.${mod.key}.desc`),
        features: Array.from(
            { length: FEATURE_COUNT[mod.key] },
            (_, index) => t(`public.features.module.${mod.key}.item${index + 1}`)
        ),
    }));

    // Highlight the module currently being read. IntersectionObserver rather than
    // a scroll listener: this is 10 sections on a public marketing page, and a
    // scroll handler firing every frame to set React state is work the browser can
    // do without us.
    useEffect(() => {
        const slugs = MODULE_KEYS.map((mod) => slugFor(mod.key));
        const sections = slugs
            .map((slug) => document.getElementById(slug))
            .filter((section) => section !== null);

        if (sections.length === 0) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibleRef.current.add(entry.target.id);
                    } else {
                        visibleRef.current.delete(entry.target.id);
                    }
                });

                // Document order, not intersection order: when two sections are
                // partly on screen the one higher up is the one being read.
                const next = slugs.find((slug) => visibleRef.current.has(slug)) ?? null;

                setActiveSlug((current) => (current === next ? current : next));
            },
            // Treat a section as current once its top clears the fixed navbar —
            // 96px matches the scroll-mt-* below, minus the nav's own height.
            { rootMargin: "-96px 0px -55% 0px" }
        );

        sections.forEach((section) => observer.observe(section));

        return () => observer.disconnect();
    }, []);

    /**
     * The pills are real anchors, so the link still works with JS disabled, on a
     * middle-click, and for "copy link address". This only takes over to add the
     * two things CSS cannot: focus, and a history entry for the back button.
     */
    const scrollToModule = (event, slug) => {
        const target = document.getElementById(slug);

        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "start",
        });

        // Without this the viewport moves but focus stays on the pill, so a screen
        // reader announces the link text while the reader is looking at a
        // different module entirely. preventScroll keeps the focus from cancelling
        // the scroll that just started.
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });

        history.pushState(null, "", `#${slug}`);
    };

    return (
        <PublicLayout active="/fitur">
            <Head title={t("public.features.meta")} />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("public.features.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                        {t("public.features.lead")}
                    </p>
                    <nav
                        aria-label={t("public.features.pillNavLabel")}
                        className="mt-8 flex flex-wrap justify-center gap-3"
                    >
                        {modules.map((m) => {
                            const slug = m.slug;
                            const isActive = activeSlug === slug;

                            return (
                                <a
                                    key={m.key}
                                    href={`#${slug}`}
                                    onClick={(event) =>
                                        scrollToModule(event, slug)
                                    }
                                    aria-current={isActive ? "true" : undefined}
                                    className={`inline-flex min-h-touch items-center rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "border-primary-400 bg-primary-50 text-primary-700 dark:border-primary-700 dark:bg-primary-950/40 dark:text-primary-300"
                                            : "bg-white text-slate-600 hover:border-primary-300 hover:text-primary-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                    }`}
                                >
                                    {m.title}
                                </a>
                            );
                        })}
                    </nav>
                </div>
            </section>

            {/* Modules */}
            <section className="pb-20 px-6">
                <div className="max-w-7xl mx-auto space-y-20">
                    {modules.map((mod, idx) => (
                        <div
                            key={mod.key}
                            id={mod.slug}
                            // The navbar is fixed, so a fragment jump would land the
                            // heading underneath it. This offsets the scroll target
                            // instead of padding every section.
                            className={`flex scroll-mt-24 flex-col ${idx % 2 === 1 ? "lg:flex-row-reverse" : "lg:flex-row"} gap-10 items-center`}
                        >
                            {/* Text */}
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                                        <mod.icon
                                            size={22}
                                            className="text-white"
                                        />
                                    </div>
                                    <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
                                        {mod.title}
                                    </h2>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 mb-5">
                                    {mod.desc}
                                </p>
                                <ul className="space-y-2.5">
                                    {mod.features.map((f, i) => (
                                        <li
                                            key={`${mod.key}-${i}`}
                                            className="flex items-start gap-2.5"
                                        >
                                            <IconCheck
                                                size={18}
                                                className="text-emerald-500 mt-0.5 shrink-0"
                                            />
                                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                                {f}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Screenshot */}
                            <div className="flex-1 w-full">
                                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl bg-white dark:bg-slate-900">
                                    <img
                                        src={mod.screenshot}
                                        alt={t("public.features.screenshotAlt", {
                                            module: mod.title,
                                        })}
                                        className="w-full"
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="bg-slate-900 dark:bg-slate-800 rounded-3xl p-10">
                        <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                            {t("public.features.cta.title")}
                        </h2>
                        <p className="text-slate-400 mb-6">
                            {t("public.features.cta.lead")}
                        </p>
                        <a
                            href={`${GITHUB_URL}/issues`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all"
                        >
                            {t("public.features.cta.button")}
                            <IconArrowRight size={16} />
                        </a>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
