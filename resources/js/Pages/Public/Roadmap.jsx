import { Head, Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import {
    IconRoute,
    IconRocket,
    IconSparkles,
    IconArrowRight,
    IconBrandGithub,
    IconCheck,
    IconBulb,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/ridhoauliama97/Nelsha Creations";

/**
 * Release history, as identifiers plus translation keys.
 *
 * Version strings are identifiers, not prose, so they stay as written. The tag,
 * the date (which carries a month name), and each bullet are keys under
 * public.roadmap.release.<slug>.* in locales/{id,en}.json.
 *
 * Slugs replace dots with underscores: i18next reads a dot as a nested
 * namespace, so `v2.10.1` would look for a `release.v2` object.
 */
const RELEASE_KEYS = [
    { version: "v2.0", slug: "v2_0", items: 3 },
    { version: "v2.1", slug: "v2_1", items: 3 },
    { version: "v2.2", slug: "v2_2", items: 3 },
    { version: "v2.3", slug: "v2_3", items: 3 },
    { version: "v2.3.1", slug: "v2_3_1", items: 4 },
    { version: "v2.4.0", slug: "v2_4_0", items: 3 },
    { version: "v2.5.0", slug: "v2_5_0", items: 2 },
    { version: "v2.6.0", slug: "v2_6_0", items: 1 },
    { version: "v2.7.0", slug: "v2_7_0", items: 1 },
    { version: "v2.8.0", slug: "v2_8_0", items: 1 },
    { version: "v2.9.0", slug: "v2_9_0", items: 1 },
    { version: "v2.10.0", slug: "v2_10_0", items: 1 },
    { version: "v2.10.1", slug: "v2_10_1", items: 1 },
    { version: "v2.10.2", slug: "v2_10_2", items: 1 },
    { version: "v2.10.3", slug: "v2_10_3", items: 1 },
    { version: "v2.10.4", slug: "v2_10_4", items: 2 },
    { version: "v2.11.0", slug: "v2_11_0", items: 4 },
    { version: "v2.12.0", slug: "v2_12_0", items: 5 },
];

const DIRECTION_KEYS = [
    { key: "mobile", icon: IconSparkles },
    { key: "ecosystem", icon: IconBulb },
    { key: "developer", icon: IconRocket },
];

export default function Roadmap() {
    const { t } = useTranslation();

    // `t` is a hook, so the timeline is built here rather than at module scope.
    // Sixteen releases, rendered once per visit — nothing measurable.
    const releases = RELEASE_KEYS.map((rel) => ({
        version: rel.version,
        tag: t(`public.roadmap.release.${rel.slug}.tag`),
        date: t(`public.roadmap.release.${rel.slug}.date`),
        items: Array.from(
            { length: rel.items },
            (_, index) => t(`public.roadmap.release.${rel.slug}.item${index + 1}`),
        ),
    }));

    const directions = DIRECTION_KEYS.map((dir) => ({
        ...dir,
        title: t(`public.roadmap.direction.${dir.key}.title`),
        desc: t(`public.roadmap.direction.${dir.key}.desc`),
    }));

    return (
        <PublicLayout active="/roadmap">
            <Head title={t("public.roadmap.meta")} />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-5 border border-primary-100 dark:border-primary-900">
                        <IconRoute size={16} />
                        {t("public.roadmap.badge")}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("public.roadmap.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        {t("public.roadmap.lead")}
                    </p>
                </div>
            </section>

            {/* Timeline */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <ol className="relative pl-8 border-l-2 border-primary-200 dark:border-primary-900 space-y-10">
                        {releases.map((rel) => (
                            <li key={rel.version} className="relative">
                                <div className="absolute -left-[41px] top-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 border-4 border-white dark:border-slate-950" />
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                        {rel.version}
                                    </h2>
                                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-900">
                                        {rel.tag}
                                    </span>
                                    <span className="text-sm text-slate-400">
                                        {rel.date}
                                    </span>
                                </div>
                                <ul className="mt-3 space-y-2">
                                    {rel.items.map((item, i) => (
                                        <li
                                            key={`${rel.version}-${i}`}
                                            className="flex items-start gap-2.5"
                                        >
                                            <IconCheck
                                                size={16}
                                                className="text-emerald-500 mt-1 shrink-0"
                                            />
                                            <span className="text-sm text-slate-600 dark:text-slate-300">
                                                {item}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* Directions */}
            <section className="py-20 px-6 bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                            {t("public.roadmap.directionsTitle")}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            {t("public.roadmap.directionsLead")}
                        </p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-6">
                        {directions.map((dir) => (
                            <div
                                key={dir.key}
                                className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                            >
                                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center mb-4">
                                    <dir.icon
                                        size={22}
                                        className="text-white"
                                    />
                                </div>
                                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                                    {dir.title}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {dir.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Community CTA */}
            <section className="py-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="bg-slate-900 dark:bg-slate-800 rounded-3xl p-10 text-center">
                        <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                            {t("public.roadmap.cta.title")}
                        </h2>
                        <p className="text-slate-400 mb-7">
                            {t("public.roadmap.cta.lead")}
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <a
                                href={`${GITHUB_URL}/issues`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all"
                            >
                                <IconBrandGithub size={18} />
                                {t("public.roadmap.cta.issue")}
                            </a>
                            <Link
                                href="/kontribusi"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-300 border border-slate-600 rounded-xl hover:border-primary-400 hover:text-primary-400 transition-colors"
                            >
                                {t("public.roadmap.cta.contribute")}
                                <IconArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
