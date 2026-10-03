import { useEffect, useRef, useState } from "react";
import { Head } from "@inertiajs/react";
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

const GITHUB_URL = "https://github.com/ridhoauliama97/larapos";

/**
 * Anchor id for a module title.
 *
 * Derived once and used for both the pill's href and the section's id. They were
 * built inline in two places before, which is the shape of a link that silently
 * stops working when only one of them is edited.
 */
const slugFor = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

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

const modules = [
    {
        icon: IconShoppingCart,
        title: "POS & Transaksi",
        desc: "Inti dari Larapos — kasir yang cepat, fleksibel, dan bisa diandalkan setiap hari.",
        screenshot: "/screenshots/02-pos-checkout.png",
        features: [
            "Pencarian produk via barcode / keyword",
            "Scan barcode dengan kamera (PWA)",
            "Cart multi-item dengan hold & resume",
            "Checkout multi-metode: tunai, transfer, Midtrans, Xendit, pay later",
            "Multi-satuan produk (pcs, box, kg, karton) dengan konversi stok",
            "Promo engine: diskon, qty break, bundle, buy-x-get-y",
            "Persetujuan diskon (approval workflow)",
            "Cetak struk thermal 58/80mm (WebUSB)",
            "Offline checkout — transaksi yang sudah disiapkan diantrikan dan disinkronkan saat online",
        ],
    },
    {
        icon: IconBuildingWarehouse,
        title: "Inventory & Multi-Warehouse",
        desc: "Kontrol penuh atas stok di semua gudang dan cabang.",
        screenshot: "/screenshots/07-warehouses.png",
        features: [
            "Produk, kategori, dan barcode",
            "Stok terpisah per gudang/cabang",
            "Transfer stok antar warehouse (draft → send → receive)",
            "Stock opname per warehouse",
            "Riwayat mutasi stok lengkap",
            "Tracking batch & expiry date (FEFO)",
            "Composite products / kits",
            "Reorder point + rekomendasi PO otomatis",
            "Notifikasi stok menipis",
        ],
    },
    {
        icon: IconTruckDelivery,
        title: "Purchasing & Supplier",
        desc: "Rantai pengadaan yang rapi dari PO sampai hutang supplier.",
        screenshot: "/screenshots/09-purchase-orders.png",
        features: [
            "Purchase Order (draft → ordered → partial → completed)",
            "Goods Receiving dengan input batch",
            "Supplier Returns",
            "Kelola data supplier",
            "Hutang supplier (payables) dengan aging analysis",
        ],
    },
    {
        icon: IconReportMoney,
        title: "Finance & Piutang",
        desc: "Arus uang terkontrol — piutang, hutang, dan pajak dalam satu tempat.",
        screenshot: "/screenshots/12-receivables.png",
        features: [
            "Piutang pelanggan dengan partial payment",
            "Aging analysis + catatan penagihan",
            "Hutang supplier & pembayaran",
            "PPN 11% (exclusive/inclusive) & data NPWP",
            "Customer portal: pelanggan lihat invoice & bayar online",
        ],
    },
    {
        icon: IconUsers,
        title: "CRM & Loyalty",
        desc: "Tumbuhkan bisnis dengan pelanggan yang kembali lagi.",
        screenshot: "/screenshots/19-members.png",
        features: [
            "Manajemen customer + wilayah Indonesia",
            "Member tiers (regular, silver, gold, platinum)",
            "Poin loyalty (earn & redeem)",
            "Voucher pelanggan",
            "Segmentasi otomatis (manual & rule-based)",
            "Campaign automation: reminder & promo",
            "WhatsApp Gateway: struk, reminder, dan promo otomatis",
        ],
    },
    {
        icon: IconChartBar,
        title: "Laporan & Insight",
        desc: "Keputusan bisnis berbasis data, bukan perasaan.",
        screenshot: "/screenshots/15-sales-report.png",
        features: [
            "Laporan penjualan dengan filter & ringkasan",
            "Laporan profit & margin analysis",
            "Advanced insights: jam sibuk, performa kasir, repeat customer",
            "PDF invoice, receipt (80/58mm), shipping label",
            "PDF piutang & hutang",
            "Export ke Excel (produk, customer, transaksi)",
        ],
    },
    {
        icon: IconShieldLock,
        title: "Admin & Keamanan",
        desc: "Siapa punya akses apa, dan siapa mengubah apa — selalu jelas.",
        screenshot: "/screenshots/31-audit-logs.png",
        features: [
            "RBAC penuh: users, roles, permissions",
            "Audit log with before/after snapshot",
            "Step-up authentication untuk aksi sensitif",
            "Import produk & customer dari Excel",
            "App versioning terpusat (APP_VERSION)",
            "Manajemen shift kasir",
        ],
    },
    {
        icon: IconCreditCard,
        title: "Payment & Pengaturan",
        desc: "Terima pembayaran apa pun yang pelanggan Anda pakai.",
        screenshot: "/screenshots/24-payment-settings.png",
        features: [
            "Payment gateway: Midtrans & Xendit",
            "Bank accounts untuk transfer manual",
            "Multi price list per kelompok pelanggan",
            "Sales target & store profile",
            "Pengaturan printer & pajak",
            "Multi-bahasa: Indonesia & English",
        ],
    },
    {
        icon: IconQrcode,
        title: "Dine-in QR & Self-Order",
        desc: "Pelanggan dapat membuka menu dari QR meja, membuat pesanan, dan memantau statusnya.",
        screenshot: "/screenshots/01-dashboard.png",
        features: [
            "Area dan floor plan meja",
            "QR code unik per meja",
            "Menu publik dan keranjang pelanggan",
            "Status order dengan polling",
            "Staff dapat menerima atau menolak pesanan",
            "Pembayaran saat ini melalui kasir",
        ],
    },
    {
        icon: IconApi,
        title: "API & Integrasi",
        desc: "Endpoint terautentikasi untuk integrasi aplikasi, perangkat, dan sinkronisasi POS.",
        screenshot: "/screenshots/01-dashboard.png",
        features: [
            "Auth token berbasis Sanctum",
            "Master data produk, customer, kategori, gudang, dan supplier",
            "Cart, shift, checkout, transaksi, dan offline sync",
            "Proteksi ability sesuai permission pengguna",
            "Dokumentasi API tersedia melalui Scramble",
        ],
    },
];

export default function Features() {
    const [activeSlug, setActiveSlug] = useState(null);
    const visibleRef = useRef(new Set());

    // Highlight the module currently being read. IntersectionObserver rather than
    // a scroll listener: this is 10 sections on a public marketing page, and a
    // scroll handler firing every frame to set React state is work the browser can
    // do without us.
    useEffect(() => {
        const slugs = modules.map((m) => slugFor(m.title));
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
            <Head title="Fitur Lengkap — Larapos" />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        Fitur Lengkap untuk Bisnis Nyata
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                        Fitur terintegrasi dari kasir harian sampai analitik
                        lanjutan, gratis digunakan dan open source di bawah
                        lisensi MIT.
                    </p>
                    <nav
                        aria-label="Daftar fitur"
                        className="mt-8 flex flex-wrap justify-center gap-3"
                    >
                        {modules.map((m) => {
                            const slug = slugFor(m.title);
                            const isActive = activeSlug === slug;

                            return (
                                <a
                                    key={m.title}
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
                            key={mod.title}
                            id={slugFor(mod.title)}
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
                                    {mod.features.map((f) => (
                                        <li
                                            key={f}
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
                                        alt={`Screenshot ${mod.title}`}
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
                            Ada fitur yang kamu butuhkan?
                        </h2>
                        <p className="text-slate-400 mb-6">
                            Karena open source, fitur baru bisa datang dari
                            siapa saja — termasuk kamu.
                        </p>
                        <a
                            href={`${GITHUB_URL}/issues`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all"
                        >
                            Ajukan ide fitur di GitHub
                            <IconArrowRight size={16} />
                        </a>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
