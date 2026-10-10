import { Head } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import {
    IconHeart,
    IconGitBranch,
    IconTestPipe,
    IconListCheck,
    IconTerminal2,
    IconArrowRight,
    IconBrandGithub,
    IconShieldCheck,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/ridhoauliama97/Nelsha Creations";

/** Branch table rows. Branch names are identifiers, so only the purpose is a key. */
const BRANCHES = ["main", "development", "feature/*", "fix/*", "release/*"];

/** Commands run before the dev server. Only the trailing comment is copy. */
const SETUP_COMMANDS = (twoTerminals) => `git clone https://github.com/ridhoauliama97/Nelsha Creations
cd point-of-sales
cp .env.example .env
composer install && npm install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link

# ${twoTerminals}
npm run dev
php artisan serve`;

/**
 * Tools with their descriptions. The command is an identifier shown verbatim;
 * the key is separate so no translation key ever contains a space.
 */
const TOOLS = [
    { key: "test", command: "php artisan test" },
    { key: "pint", command: "vendor/bin/pint" },
];

const CHECKLIST_COUNT = 5;

export default function Contributing() {
    const { t } = useTranslation();

    const checklist = Array.from(
        { length: CHECKLIST_COUNT },
        (_, i) => t(`public.contributing.checklist.item${i + 1}`),
    );

    return (
        <PublicLayout active="/kontribusi">
            <Head title={t("public.contributing.meta")} />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-5 border border-primary-100 dark:border-primary-900">
                        <IconHeart size={16} />
                        {t("public.contributing.badge")}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("public.contributing.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        {t("public.contributing.lead")}
                    </p>
                </div>
            </section>

            {/* Git Flow */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconGitBranch
                            size={24}
                            className="text-primary-500"
                        />
                        {t("public.contributing.gitWorkflow.title")}
                    </h2>
                    {/* The table scrolls horizontally on narrow screens. tabindex
                        makes that scroll keyboard-reachable, which a wrapping
                        div would otherwise take away. */}
                    <div
                        tabIndex={0}
                        role="region"
                        aria-label={t("public.contributing.gitWorkflow.title")}
                        className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
                    >
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-800/60 text-left">
                                    <th className="px-5 py-3 font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            "public.contributing.gitWorkflow.branchHeader",
                                        )}
                                    </th>
                                    <th className="px-5 py-3 font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            "public.contributing.gitWorkflow.purposeHeader",
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {BRANCHES.map((branch) => (
                                    <tr key={branch}>
                                        <td className="px-5 py-3 font-mono text-primary-600 dark:text-primary-400 whitespace-nowrap">
                                            {branch}
                                        </td>
                                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                                            {t(
                                                `public.contributing.gitWorkflow.branches.${branch}`,
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-6 rounded-xl bg-slate-100 dark:bg-slate-800/60 px-5 py-4 text-sm font-mono text-slate-600 dark:text-slate-300 text-center">
                        {t("public.contributing.gitWorkflow.flow")}
                    </div>
                </div>
            </section>

            {/* Setup Dev */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconTerminal2
                            size={24}
                            className="text-primary-500"
                        />
                        {t("public.contributing.setup.title")}
                    </h2>
                    <div className="bg-slate-900 dark:bg-slate-800 rounded-2xl p-6 overflow-hidden">
                        <pre className="text-sm text-slate-300 font-mono overflow-x-auto leading-relaxed">
                            {SETUP_COMMANDS(
                                t("public.contributing.setup.twoTerminals"),
                            )}
                        </pre>
                    </div>
                    {/* One interpolated sentence rather than a sentence wrapped
                        around <code> elements. Indonesian and English put these
                        literals in the same order today, but a translation is
                        free to reorder them, and a fixed set of inline elements
                        cannot follow it. Plain text is the honest encoding. */}
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        {t("public.contributing.setup.seedNote", {
                            command: "migrate --seed",
                            admin: "admin.nelsha@gmail.com",
                            cashier: "cashier.nelsha@gmail.com",
                            password: "password",
                        })}
                    </p>
                </div>
            </section>

            {/* Testing */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconTestPipe
                            size={24}
                            className="text-primary-500"
                        />
                        {t("public.contributing.testing.title")}
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        {TOOLS.map((tool) => (
                            <div
                                key={tool.key}
                                className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                            >
                                <div className="font-mono text-sm text-primary-600 dark:text-primary-400 mb-1">
                                    {tool.command}
                                </div>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    {t(
                                        `public.contributing.testing.tools.${tool.key}`,
                                    )}
                                </p>
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        {t("public.contributing.testing.tip")}
                    </p>
                </div>
            </section>

            {/* PR Checklist */}
            <section className="pb-16 px-6">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <IconListCheck
                            size={24}
                            className="text-primary-500"
                        />
                        {t("public.contributing.checklist.title")}
                    </h2>
                    <ul className="space-y-3">
                        {checklist.map((item, i) => (
                            <li
                                key={i}
                                className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                            >
                                <IconShieldCheck
                                    size={20}
                                    className="text-emerald-500 mt-0.5 shrink-0"
                                />
                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                    {item}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-3xl p-10 text-center text-white">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3">
                            {t("public.contributing.cta.title")}
                        </h2>
                        <p className="opacity-90 mb-7">
                            {t("public.contributing.cta.lead")}
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <a
                                href={`${GITHUB_URL}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-600 font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                            >
                                {t("public.contributing.cta.findIssue")}
                            </a>
                            <a
                                href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 border border-white/40 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors"
                            >
                                <IconBrandGithub size={18} />
                                {t("public.contributing.cta.readContributing")}
                                <IconArrowRight size={16} />
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
