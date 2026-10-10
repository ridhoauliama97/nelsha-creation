import { useTranslation } from 'react-i18next';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    IconShoppingCart,
    IconWallet,
    IconBuildingWarehouse,
    IconReceiptTax,
    IconChartBar,
    IconReportMoney,
    IconUsers,
    IconBrandWhatsapp,
    IconShieldLock,
    IconCloudOff,
    IconQrcode,
    IconApi,
    IconBrandGithub,
    IconStar,
    IconArrowRight,
    IconTerminal2,
    IconDeviceMobile,
} from '@tabler/icons-react';

const GITHUB_URL = 'https://github.com/ridhoauliama97/Nelsha Creations';
// Both point at the in-app reader rather than raw markdown on GitHub: a guest who
// lands here should be able to read the docs without leaving the site.
const DOCS_URL = '/dokumentasi';
const GALLERY_URL = '/dokumentasi/screenshots';

// Proper nouns and version numbers — deliberately not translated.
const techStack = [
    { name: 'Laravel 13', color: 'bg-red-500' },
    { name: 'Inertia.js 3', color: 'bg-purple-500' },
    { name: 'React 19', color: 'bg-cyan-500' },
    { name: 'Tailwind CSS', color: 'bg-sky-500' },
    { name: 'PostgreSQL', color: 'bg-orange-500' },
    { name: 'PWA', color: 'bg-emerald-500' },
];

const screenshots = [
    { src: '/screenshots/01-dashboard.png', titleKey: 'dashboard', span: 'col-span-2 row-span-2' },
    { src: '/screenshots/02-pos-checkout.png', titleKey: 'pos' },
    { src: '/screenshots/06-stock-opnames.png', titleKey: 'opname' },
    { src: '/screenshots/12-receivables.png', titleKey: 'receivables' },
    { src: '/screenshots/15-sales-report.png', titleKey: 'salesReport' },
];

// `t` is a hook, so everything with copy in it is built inside the component
// rather than at module scope. The arrays are tiny and this page is rendered
// once per visit, so rebuilding them costs nothing and keeps the JSX reading
// `{feature.title}` instead of a key lookup on every line.
export default function Welcome() {
    const { t } = useTranslation();

    const stats = [
        { value: '200+', label: t('public.welcome.stats.stars') },
        { value: '44+', label: t('public.welcome.stats.features') },
        { value: 'MIT', label: t('public.welcome.stats.openSource') },
        { value: '8', label: t('public.welcome.stats.modules') },
    ];

    const features = [
        {
            icon: IconShoppingCart,
            title: t('public.welcome.feature.pos.title'),
            desc: t('public.welcome.feature.pos.desc'),
        },
        {
            icon: IconWallet,
            title: t('public.welcome.feature.payments.title'),
            desc: t('public.welcome.feature.payments.desc'),
        },
        {
            icon: IconBuildingWarehouse,
            title: t('public.welcome.feature.warehouse.title'),
            desc: t('public.welcome.feature.warehouse.desc'),
        },
        {
            icon: IconReceiptTax,
            title: t('public.welcome.feature.tax.title'),
            desc: t('public.welcome.feature.tax.desc'),
        },
        {
            icon: IconChartBar,
            title: t('public.welcome.feature.reports.title'),
            desc: t('public.welcome.feature.reports.desc'),
        },
        {
            icon: IconReportMoney,
            title: t('public.welcome.feature.finance.title'),
            desc: t('public.welcome.feature.finance.desc'),
        },
        {
            icon: IconUsers,
            title: t('public.welcome.feature.crm.title'),
            desc: t('public.welcome.feature.crm.desc'),
        },
        {
            icon: IconBrandWhatsapp,
            title: t('public.welcome.feature.whatsapp.title'),
            desc: t('public.welcome.feature.whatsapp.desc'),
        },
        {
            icon: IconShieldLock,
            title: t('public.welcome.feature.rbac.title'),
            desc: t('public.welcome.feature.rbac.desc'),
        },
        {
            icon: IconCloudOff,
            title: t('public.welcome.feature.offline.title'),
            desc: t('public.welcome.feature.offline.desc'),
        },
        {
            icon: IconQrcode,
            title: t('public.welcome.feature.dineIn.title'),
            desc: t('public.welcome.feature.dineIn.desc'),
        },
        {
            icon: IconApi,
            title: t('public.welcome.feature.api.title'),
            desc: t('public.welcome.feature.api.desc'),
        },
    ];

    const faqs = [
        { q: t('public.welcome.faq.free.q'), a: t('public.welcome.faq.free.a') },
        { q: t('public.welcome.faq.multiBranch.q'), a: t('public.welcome.faq.multiBranch.a') },
        { q: t('public.welcome.faq.offline.q'), a: t('public.welcome.faq.offline.a') },
        { q: t('public.welcome.faq.install.q'), a: t('public.welcome.faq.install.a') },
        { q: t('public.welcome.faq.contribute.q'), a: t('public.welcome.faq.contribute.a') },
    ];

    return (
        <PublicLayout>
            <Head title={t('public.welcome.meta')} />

            {/* ============ HERO ============ */}
            <section className="px-6 pb-16 pt-28">
                <div className="mx-auto max-w-7xl">
                    <div className="mx-auto max-w-4xl text-center">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-600 dark:border-primary-900 dark:bg-primary-950/50 dark:text-primary-400">
                            <IconBrandGithub size={16} />
                            {t('public.welcome.hero.badge')}
                        </div>

                        <h1 className="text-5xl font-extrabold leading-tight text-slate-900 dark:text-white md:text-6xl">
                            {t('public.welcome.hero.title')}
                            <span className="mt-2 block bg-gradient-to-r from-primary-500 to-primary-600 bg-clip-text text-transparent">
                                {t('public.welcome.hero.titleAccent')}
                            </span>
                        </h1>

                        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
                            {t('public.welcome.hero.lead')}
                        </p>

                        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-primary-500/30 transition-all hover:from-primary-600 hover:to-primary-700 sm:w-auto"
                            >
                                <IconStar size={20} />
                                {t('public.welcome.hero.starCta')}
                                <IconArrowRight size={18} />
                            </a>
                            <Link
                                href="/login"
                                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-8 py-4 text-base font-semibold text-slate-700 transition-all hover:border-primary-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 sm:w-auto"
                            >
                                <IconDeviceMobile size={20} />
                                {t('public.welcome.hero.tryDemo')}
                            </Link>
                        </div>
                    </div>

                    {/* App preview */}
                    <div className="relative mt-16">
                        <div className="pointer-events-none absolute inset-0 bottom-0 top-auto z-10 h-32 bg-gradient-to-t from-slate-50 to-transparent dark:from-slate-950" />
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center gap-2 bg-slate-100 px-4 py-3 dark:bg-slate-800">
                                <div className="flex gap-2">
                                    <div className="h-3 w-3 rounded-full bg-red-400" />
                                    <div className="h-3 w-3 rounded-full bg-yellow-400" />
                                    <div className="h-3 w-3 rounded-full bg-green-400" />
                                </div>
                                <div className="flex-1 text-center text-xs text-slate-500">
                                    Nelsha Creations.web.id
                                </div>
                            </div>
                            <img
                                src="/media/revamp-pos.png"
                                alt={t('public.welcome.hero.previewAlt')}
                                className="w-full"
                                loading="lazy"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* ============ STATS ============ */}
            <section className="border-y border-slate-200 bg-white px-6 py-12 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 md:grid-cols-4">
                    {stats.map((stat) => (
                        <div key={stat.label} className="text-center">
                            <div className="text-3xl font-extrabold text-primary-600 dark:text-primary-400 md:text-4xl">
                                {stat.value}
                            </div>
                            <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ============ SCREENSHOTS ============ */}
            <section id="screenshot" className="px-6 py-20">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-14 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">
                            {t('public.welcome.screenshots.title')}
                        </h2>
                        <p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">
                            {t('public.welcome.screenshots.lead')}
                        </p>
                    </div>

                    <div className="grid auto-rows-[140px] grid-cols-2 gap-4 md:auto-rows-[180px] md:grid-cols-3">
                        {screenshots.map((shot) => {
                            const title = t(`public.welcome.screenshots.item.${shot.titleKey}`);

                            return (
                                <div
                                    key={shot.src}
                                    className={`${shot.span || ''} group relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800`}
                                >
                                    <img
                                        src={shot.src}
                                        alt={title}
                                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                        loading="lazy"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                                        <span className="text-xs font-medium text-white">
                                            {title}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-8 text-center">
                        <Link
                            href={GALLERY_URL}
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400"
                        >
                            {t('public.welcome.screenshots.viewAll')}
                            <IconArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ FEATURES ============ */}
            <section
                id="fitur"
                className="border-y border-slate-200 bg-white px-6 py-20 dark:border-slate-800 dark:bg-slate-900/50"
            >
                <div className="mx-auto max-w-7xl">
                    <div className="mb-16 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">
                            {t('public.welcome.features.title')}
                        </h2>
                        <p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">
                            {t('public.welcome.features.lead')}
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature) => (
                            <div
                                key={feature.title}
                                className="group rounded-2xl border border-slate-100 bg-slate-50 p-6 transition-all hover:border-primary-200 hover:shadow-lg hover:shadow-primary-500/5 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-primary-800"
                            >
                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 transition-transform group-hover:scale-110">
                                    <feature.icon size={24} className="text-white" />
                                </div>
                                <h3 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">
                                    {feature.title}
                                </h3>
                                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                    {feature.desc}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 text-center">
                        <Link
                            href="/fitur"
                            className="inline-flex items-center gap-2 rounded-xl border border-primary-200 px-6 py-3 text-sm font-semibold text-primary-600 transition-colors hover:bg-primary-50 dark:border-primary-800 dark:text-primary-400 dark:hover:bg-primary-950/40"
                        >
                            {t('public.welcome.features.exploreAll')}
                            <IconArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ TECH STACK ============ */}
            <section className="px-6 py-16">
                <div className="mx-auto max-w-4xl text-center">
                    <h2 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
                        {t('public.welcome.techStack.title')}
                    </h2>
                    <p className="mb-10 text-slate-600 dark:text-slate-400">
                        {t('public.welcome.techStack.lead')}
                    </p>
                    <div className="flex flex-wrap justify-center gap-4">
                        {techStack.map((tech) => (
                            <div
                                key={tech.name}
                                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-3 dark:border-slate-700 dark:bg-slate-800"
                            >
                                <div className={`h-3 w-3 rounded-full ${tech.color}`} />
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {tech.name}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ============ INSTALLATION ============ */}
            <section
                id="instalasi"
                className="border-y border-slate-200 bg-white px-6 py-20 dark:border-slate-800 dark:bg-slate-900/50"
            >
                <div className="mx-auto max-w-4xl">
                    <div className="mb-12 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">
                            {t('public.welcome.install.title')}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400">
                            {t('public.welcome.install.lead')}
                        </p>
                    </div>

                    <div className="overflow-hidden rounded-2xl bg-slate-900 p-6 dark:bg-slate-800">
                        <div className="mb-4 flex items-center gap-2">
                            <IconTerminal2 size={16} className="text-slate-500" />
                            <span className="font-mono text-xs text-slate-500">bash</span>
                        </div>
                        {/* The commands are identical in both languages; only the two
                            comments inside the block are copy, so they interpolate. */}
                        <pre className="overflow-x-auto font-mono text-sm leading-relaxed text-slate-300">
                            {`git clone https://github.com/ridhoauliama97/Nelsha Creations
cd point-of-sales
composer install
PUPPETEER_SKIP_DOWNLOAD=true npm install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link

# ${t('public.welcome.install.commentRun')}
composer run dev

# ${t('public.welcome.install.commentOpen')}`}
                        </pre>
                    </div>

                    <div className="mt-6 text-center">
                        <Link
                            href={DOCS_URL}
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400"
                        >
                            {t('public.welcome.install.readDocs')}
                            <IconArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ DEMO ============ */}
            <section className="px-6 py-16">
                <div className="mx-auto max-w-3xl">
                    <div className="rounded-2xl border border-primary-200 bg-primary-50/50 p-8 text-center dark:border-primary-900 dark:bg-primary-950/30">
                        <h2 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
                            {t('public.welcome.demo.title')}
                        </h2>
                        <p className="mb-6 text-slate-600 dark:text-slate-400">
                            {t('public.welcome.demo.lead')}
                        </p>
                        <Link
                            href="/setup"
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-4 font-semibold text-white shadow-lg shadow-primary-500/25 transition-all hover:from-primary-600 hover:to-primary-700"
                        >
                            {t('public.welcome.demo.cta')}
                            <IconArrowRight size={18} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ FAQ ============ */}
            <section
                id="faq"
                className="border-y border-slate-200 bg-white px-6 py-20 dark:border-slate-800 dark:bg-slate-900/50"
            >
                <div className="mx-auto max-w-3xl">
                    <div className="mb-12 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">
                            {t('public.welcome.faq.title')}
                        </h2>
                    </div>
                    <div className="space-y-4">
                        {faqs.map((faq) => (
                            <details
                                key={faq.q}
                                className="group rounded-xl border border-slate-200 bg-slate-50 transition-all open:shadow-md dark:border-slate-700 dark:bg-slate-800/50"
                            >
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                                    <span className="font-medium text-slate-900 dark:text-white">
                                        {faq.q}
                                    </span>
                                    <span className="text-lg text-primary-500 transition-transform group-open:rotate-45">
                                        +
                                    </span>
                                </summary>
                                <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                    {faq.a}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* ============ CTA ============ */}
            <section className="px-6 py-20">
                <div className="mx-auto max-w-4xl">
                    <div className="rounded-3xl bg-gradient-to-r from-primary-500 to-primary-600 p-12 text-center text-white">
                        <h2 className="mb-4 text-3xl font-bold md:text-4xl">
                            {t('public.welcome.cta.title')}
                        </h2>
                        <p className="mx-auto mb-8 max-w-xl text-lg opacity-90">
                            {t('public.welcome.cta.lead')}
                        </p>
                        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 font-semibold text-primary-600 transition-colors hover:bg-slate-50"
                            >
                                <IconBrandGithub size={20} />
                                {t('public.welcome.hero.starCta')}
                            </a>
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-2 rounded-2xl border border-white/40 px-8 py-4 font-semibold text-white transition-colors hover:bg-white/10"
                            >
                                {t('public.welcome.hero.tryDemo')}
                                <IconArrowRight size={18} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
