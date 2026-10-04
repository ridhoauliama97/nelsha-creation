import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import toast from 'react-hot-toast';
import POSLayout from '@/Layouts/POSLayout';
import ProductGrid from '@/Components/POS/ProductGrid';
import CustomerSelect from '@/Components/POS/CustomerSelect';
import NumpadModal from '@/Components/POS/NumpadModal';
import Select from '@/Components/Dashboard/Select';
import HeldTransactions, { HoldButton } from '@/Components/POS/HeldTransactions';
import useBarcodeScanner from '@/Hooks/useBarcodeScanner';
import { getProductImageUrl } from '@/Utils/imageUrl';
import { useAuthorization } from '@/Utils/authorization';
import {
    queueTransaction,
    getPendingTransactions,
    removePendingTransaction,
} from '@/Utils/offlineDb';
import {
    IconShoppingCart,
    IconReceipt,
    IconKeyboard,
    IconTrash,
    IconCash,
    IconCreditCard,
    IconBuildingBank,
    IconWallet,
} from '@tabler/icons-react';

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    });

const roundUpToNearest = (value, step) => Math.ceil(value / step) * step;

export default function Index({
    carts = [],
    carts_total = 0,
    heldCarts = [],
    customers = [],
    products = [],
    categories = [],
    initialPricingPreview = { items: [], summary: {} },
    paymentGateways = [],
    defaultPaymentGateway = 'cash',
    bankAccounts = [],
    loyaltyTierOptions = [],
}) {
    const { t } = useTranslation();
    const { errors, flash, activeCashierShift } = usePage().props;
    const { can } = useAuthorization();
    const canOpenShift = can('cashier-shifts-open');

    // Pelanggan default POS adalah customer id 1 (walk-in "Default").
    const defaultCustomer = useMemo(
        () => customers.find((customer) => Number(customer.id) === 1) ?? null,
        [customers]
    );
    const sortedCustomers = useMemo(() => {
        return [...customers].sort((a, b) => {
            if (Number(a.id) === 1) return -1;
            if (Number(b.id) === 1) return 1;
            return 0;
        });
    }, [customers]);

    // State
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [addingProductId, setAddingProductId] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(defaultCustomer);
    const [pricingPreview, setPricingPreview] = useState(initialPricingPreview);
    const [isLoadingPricing, setIsLoadingPricing] = useState(false);
    const [discountPercentInput, setDiscountPercentInput] = useState('');
    const [redeemPointsInput, setRedeemPointsInput] = useState('');
    const [cashInput, setCashInput] = useState('');
    const [shippingInput, setShippingInput] = useState('');
    const [orderType, setOrderType] = useState('in_store');
    const [orderNote, setOrderNote] = useState('');
    const [paymentMethod, setPaymentMethod] = useState(defaultPaymentGateway ?? 'cash');
    const [payLater, setPayLater] = useState(false);
    const [dueDate, setDueDate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [mobileView, setMobileView] = useState('products'); // 'products' | 'cart'
    const [numpadOpen, setNumpadOpen] = useState(false);
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [selectedBankAccount, setSelectedBankAccount] = useState(null);
    const [selectedVoucherId, setSelectedVoucherId] = useState('');
    const [openingCashInput, setOpeningCashInput] = useState('');
    const [shiftNotesInput, setShiftNotesInput] = useState('');
    const normalizedSelectedCategory = selectedCategory === null ? null : Number(selectedCategory);
    const pricingItemsByCartId = useMemo(() => {
        const items = pricingPreview?.items || [];

        return items.reduce((accumulator, item) => {
            accumulator[item.cart_id] = item;

            return accumulator;
        }, {});
    }, [pricingPreview]);

    // Ref for search input to enable keyboard focus
    const searchInputRef = useRef(null);

    // Set default payment method
    useEffect(() => {
        setPaymentMethod(defaultPaymentGateway ?? 'cash');
    }, [defaultPaymentGateway]);

    useEffect(() => {
        setPricingPreview(initialPricingPreview);
    }, [initialPricingPreview]);

    // Show flash messages
    useEffect(() => {
        if (flash?.error) toast.error(flash.error);
        if (flash?.success) toast.success(flash.success);
    }, [flash]);

    // Barcode scanner integration
    const handleBarcodeScan = useCallback(
        (barcode) => {
            const product = products.find(
                (p) => p.barcode?.toLowerCase() === barcode.toLowerCase()
            );

            if (product) {
                if (product.stock > 0) {
                    handleAddToCart(product);
                    toast.success(`${product.title} ditambahkan (barcode)`);
                } else {
                    toast.error(t('transactions.outOfStock', { name: product.title }));
                }
            } else {
                toast.error(t('transactions.productNotFoundNamed', { barcode }));
            }
        },
        [products]
    );

    useBarcodeScanner(handleBarcodeScan, {
        enabled: true,
        minLength: 3,
    });

    // Calculations
    const discountPercent = useMemo(() => {
        const value = parseFloat(discountPercentInput);

        return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
    }, [discountPercentInput]);
    // Manual discount applies to the subtotal after promo, voucher, and loyalty points
    // (same base the backend clamps against; voucher/loyalty totals never depend on it)
    const percentBase = useMemo(
        () =>
            Math.max(
                0,
                Number(pricingPreview?.summary?.subtotal_after_promo ?? 0) -
                    Number(pricingPreview?.summary?.voucher_discount_total ?? 0) -
                    Number(pricingPreview?.summary?.loyalty_discount_total ?? 0)
            ),
        [pricingPreview]
    );
    const discount = useMemo(
        () => Math.min(Math.round((percentBase * discountPercent) / 100), percentBase),
        [discountPercent, percentBase]
    );
    const shipping = useMemo(() => Math.max(0, Number(shippingInput) || 0), [shippingInput]);
    const baseSubtotal = useMemo(
        () => Number(pricingPreview?.summary?.base_subtotal ?? carts_total ?? 0),
        [pricingPreview, carts_total]
    );
    const promoDiscount = useMemo(
        () => Number(pricingPreview?.summary?.promo_discount_total ?? 0),
        [pricingPreview]
    );
    const voucherDiscount = useMemo(
        () => Number(pricingPreview?.summary?.voucher_discount_total ?? 0),
        [pricingPreview]
    );
    const loyaltyDiscount = useMemo(
        () => Number(pricingPreview?.summary?.loyalty_discount_total ?? 0),
        [pricingPreview]
    );
    const taxTotal = useMemo(
        () => Number(pricingPreview?.summary?.tax_total ?? 0),
        [pricingPreview]
    );
    const payable = useMemo(
        () => Number(pricingPreview?.summary?.grand_total ?? 0),
        [pricingPreview]
    );
    const quickCashAmounts = useMemo(() => {
        if (payable <= 0) return [];

        return [
            ...new Set([
                payable,
                roundUpToNearest(payable, 10000),
                roundUpToNearest(payable, 50000),
                roundUpToNearest(payable, 100000),
            ]),
        ]
            .filter((amount) => amount >= payable)
            .slice(0, 4);
    }, [payable]);
    const isCashPayment = !payLater && paymentMethod === 'cash';
    const isDelivery = orderType === 'delivery';
    const cash = useMemo(
        () => (isCashPayment ? Math.max(0, Number(cashInput) || 0) : payable),
        [cashInput, isCashPayment, payable]
    );
    const cartCount = useMemo(
        () => carts.reduce((total, item) => total + Number(item.qty), 0),
        [carts]
    );
    const pricingDependency = useMemo(
        () => carts.map((item) => `${item.id}:${item.qty}`).join('|'),
        [carts]
    );

    useEffect(() => {
        if (carts.length === 0) {
            setPricingPreview({
                items: [],
                summary: {
                    base_subtotal: 0,
                    promo_discount_total: 0,
                    subtotal_after_promo: 0,
                    voucher_discount_total: 0,
                    loyalty_discount_total: 0,
                    manual_discount_total: 0,
                    shipping_cost: 0,
                    tax_total: 0,
                    grand_total: 0,
                },
            });

            return;
        }

        let cancelled = false;
        setIsLoadingPricing(true);

        axios
            .post(route('transactions.pricing-preview'), {
                customer_id: selectedCustomer?.id ?? null,
                discount,
                shipping_cost: shipping,
                redeem_points: Number(redeemPointsInput || 0),
                customer_voucher_id: selectedVoucherId || null,
            })
            .then((response) => {
                if (!cancelled) {
                    setPricingPreview(response.data?.data ?? initialPricingPreview);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    toast.error(t('transactions.promoLoadFailed'));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingPricing(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [
        selectedCustomer?.id,
        pricingDependency,
        discount,
        shipping,
        redeemPointsInput,
        selectedVoucherId,
    ]);

    useEffect(() => {
        if (!selectedCustomer?.is_loyalty_member) {
            setRedeemPointsInput('');
            setSelectedVoucherId('');
        }
    }, [selectedCustomer?.id, selectedCustomer?.is_loyalty_member]);

    useEffect(() => {
        const eligibleVoucherIds = new Set(
            (pricingPreview?.eligible_vouchers || []).map((voucher) => String(voucher.id))
        );

        if (selectedVoucherId && !eligibleVoucherIds.has(selectedVoucherId)) {
            setSelectedVoucherId('');
        }
    }, [pricingPreview?.eligible_vouchers, selectedVoucherId]);

    // Payment options
    const paymentOptions = useMemo(() => {
        const options = Array.isArray(paymentGateways)
            ? paymentGateways.filter(
                  (gateway) => gateway?.value && gateway.value.toLowerCase() !== 'cash'
              )
            : [];

        return [
            {
                value: 'cash',
                label: t('transactions.paymentMethods.cash'),
                description: t('transactions.paymentMethods.cashHint'),
            },
            ...options,
        ];
    }, [paymentGateways, t]);

    // Auto-set cash input for non-cash payment
    useEffect(() => {
        if (!isCashPayment && payable >= 0) {
            setCashInput(String(payable));
        }
    }, [isCashPayment, payable]);

    const handleOpenShift = () => {
        router.post(route('cashier-shifts.store'), {
            opening_cash: Number(openingCashInput || 0),
            notes: shiftNotesInput,
            redirect_to: 'transactions',
        });
    };

    // Handle add product to cart
    const handleAddToCart = async (product, unit = null) => {
        if (!product?.id) return;

        setAddingProductId(product.id);

        router.post(
            route('transactions.addToCart'),
            {
                product_id: product.id,
                sell_price: unit ? unit.sell_price : product.sell_price,
                qty: 1,
                unit_id: unit ? unit.unit_id : undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        unit
                            ? t('transactions.productAddedWithUnit', {
                                  name: product.title,
                                  unit: unit.code,
                              })
                            : t('transactions.productAdded', { name: product.title })
                    );
                    setAddingProductId(null);
                },
                onError: () => {
                    toast.error(t('transactions.addProductFailed'));
                    setAddingProductId(null);
                },
            }
        );
    };

    // Handle update cart quantity
    const handleUpdateQty = (cartId, newQty) => {
        if (newQty < 1) return;

        router.patch(
            route('transactions.updateCart', cartId),
            { qty: newQty },
            {
                preserveScroll: true,
                onError: (errors) => {
                    toast.error(errors?.message || t('transactions.updateQtyFailed'));
                },
            }
        );
    };

    // Handle numpad confirm for cash input
    const handleNumpadConfirm = useCallback((value) => {
        setCashInput(String(value));
    }, []);

    const handleOrderTypeChange = (value) => {
        setOrderType(value);

        if (value !== 'delivery') {
            setShippingInput('');
        }
    };

    // Handle hold transaction
    const [isHolding, setIsHolding] = useState(false);

    const handleHoldCart = async (label = null) => {
        if (carts.length === 0) {
            toast.error(t('transactions.cartEmpty'));
            return;
        }

        setIsHolding(true);

        router.post(
            route('transactions.hold'),
            { label },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t('transactions.heldSuccess'));
                    setIsHolding(false);
                },
                onError: (errors) => {
                    toast.error(errors?.message || t('transactions.holdFailed'));
                    setIsHolding(false);
                },
            }
        );
    };

    // Pending offline transactions
    const flushPendingTransactions = useCallback(async () => {
        if (!navigator.onLine) return;

        const pending = await getPendingTransactions();
        if (pending.length === 0) return;

        let data;
        try {
            const res = await axios.post(
                '/api/v1/pos/transactions/sync',
                {
                    transactions: pending.map((row) => ({
                        ...row.data,
                        queue_id: row.id,
                    })),
                },
                { headers: { Accept: 'application/json' } }
            );
            data = res.data;
        } catch (e) {
            // Previously unhandled: the rejection escaped, so a 401/500 left the
            // queue stranded with no message and it retried silently on every load.
            // Keep the rows and tell the cashier the sync is still pending.
            const status = e.response?.status;
            toast.error(
                status === 401 || status === 403
                    ? t('transactions.syncRejected')
                    : t('transactions.syncFailed', {
                          status: status ?? t('transactions.syncNetwork'),
                          count: pending.length,
                      }),
                { duration: 8000 }
            );
            return;
        }

        const results = data?.data?.results || [];
        let synced = 0;

        for (let i = 0; i < results.length; i++) {
            const result = results[i];
            const row = pending[i];

            if (['synced', 'pending_approval', 'duplicate'].includes(result.status)) {
                await removePendingTransaction(row.id);
                synced++;
            } else {
                toast.error(
                    t('transactions.syncRowFailed', {
                        reason: result.reason || t('transactions.unknownError'),
                    })
                );
            }
        }

        if (synced > 0) {
            toast.success(`${synced} transaksi offline tersinkronisasi. Page akan dimuat ulang.`, {
                duration: 2500,
            });
            router.reload({ only: ['carts', 'carts_total'] });
        }
    }, []);

    // Flush pending transactions on mount (if online)
    useEffect(() => {
        if (navigator.onLine) {
            flushPendingTransactions().catch(() => {});
        }
    }, [flushPendingTransactions]);

    // Flush on reconnect
    useEffect(() => {
        const handleOnline = () => {
            flushPendingTransactions().catch(() => {});
        };

        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [flushPendingTransactions]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Don't trigger if user is typing in an input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.key) {
                case '/':
                case 'F5':
                    e.preventDefault();
                    // Focus search input
                    if (searchInputRef.current) {
                        searchInputRef.current.focus();
                    }
                    break;
                case 'F1':
                    e.preventDefault();
                    setNumpadOpen(true);
                    break;
                case 'F2':
                    e.preventDefault();
                    if (carts.length > 0 && selectedCustomer) handleSubmitTransaction();
                    break;
                case 'F3':
                    e.preventDefault();
                    setMobileView(mobileView === 'products' ? 'cart' : 'products');
                    break;
                case 'F4':
                    e.preventDefault();
                    setShowShortcuts(!showShortcuts);
                    break;
                case 'Escape':
                    setNumpadOpen(false);
                    setShowShortcuts(false);
                    setSearchQuery('');
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [carts, selectedCustomer, mobileView, showShortcuts]);

    // Handle remove from cart
    const handleRemoveFromCart = (cartId) => {
        router.delete(route('transactions.destroyCart', cartId), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('transactions.itemRemoved'));
            },
            onError: () => {
                toast.error(t('transactions.itemRemoveFailed'));
            },
        });
    };

    // Handle submit transaction
    const handleSubmitTransaction = () => {
        if (carts.length === 0) {
            toast.error(t('transactions.cartStillEmpty'));
            return;
        }

        // ponytail: walk-in tanpa pelanggan boleh; nota piutang wajib pelanggan (piutang butuh customer)
        if (payLater && !selectedCustomer?.id) {
            toast.error(t('transactions.payLaterNeedsCustomer'));
            return;
        }

        if (payLater && !dueDate) {
            toast.error(t('transactions.payLaterNeedsDueDate'));
            return;
        }

        if (!payLater && isCashPayment && cash < payable) {
            toast.error(t('transactions.amountBelowTotal'));
            return;
        }

        // Validate bank transfer requires bank selection
        const isBankTransfer = paymentMethod === 'bank_transfer';
        if (isBankTransfer && !selectedBankAccount) {
            toast.error(t('transactions.pickBankAccount'));
            return;
        }

        setIsSubmitting(true);

        if (!navigator.onLine) {
            const payload = {
                client_uuid: crypto.randomUUID(),
                customer_id: selectedCustomer?.id ?? null,
                discount,
                redeem_points: Number(redeemPointsInput || 0),
                customer_voucher_id: selectedVoucherId || null,
                shipping_cost: shipping,
                grand_total: payable,
                cash: isCashPayment ? cash : payable,
                payment_gateway: payLater ? null : isCashPayment ? null : paymentMethod,
                pay_later: payLater,
                due_date: payLater ? dueDate : null,
                bank_account_id: isBankTransfer ? selectedBankAccount?.id : null,
                order_type: orderType,
                note: orderNote || null,
                items: carts.map((item) => ({
                    product_id: item.product_id,
                    unit_id: item.unit?.id ?? item.unit_id ?? null,
                    qty: Number(item.qty),
                })),
            };
            // `carts` is an Inertia prop (server-side cart), not local state, so it
            // cannot be cleared here while offline. The server clears it when the
            // queue flushes and the page reloads carts (see the sync effect above).
            queueTransaction(payload)
                .then(() => {
                    setPricingPreview(initialPricingPreview);
                    toast.success(t('transactions.offlineSaved'));
                })
                .catch(() => {
                    toast.error(t('transactions.offlineSaveFailed'));
                })
                .finally(() => setIsSubmitting(false));
            return;
        }

        router.post(
            route('transactions.store'),
            {
                customer_id: selectedCustomer?.id ?? null,
                discount,
                redeem_points: Number(redeemPointsInput || 0),
                customer_voucher_id: selectedVoucherId || null,
                shipping_cost: shipping,
                grand_total: payable,
                cash: isCashPayment ? cash : payable,
                change: isCashPayment ? Math.max(cash - payable, 0) : 0,
                payment_gateway: payLater ? null : isCashPayment ? null : paymentMethod,
                bank_account_id: isBankTransfer ? selectedBankAccount?.id : null,
                pay_later: payLater,
                due_date: dueDate,
                order_type: orderType,
                note: orderNote || null,
            },
            {
                onSuccess: () => {
                    setDiscountPercentInput('');
                    setRedeemPointsInput('');
                    setCashInput('');
                    setShippingInput('');
                    setSelectedCustomer(defaultCustomer);
                    setSelectedBankAccount(null);
                    setSelectedVoucherId('');
                    setPaymentMethod(defaultPaymentGateway ?? 'cash');
                    setPayLater(false);
                    setDueDate('');
                    setOrderType('in_store');
                    setOrderNote('');
                    setIsSubmitting(false);
                    toast.success(t('transactions.checkoutSuccess'));
                },
                onError: () => {
                    setIsSubmitting(false);
                    toast.error(t('transactions.checkoutFailed'));
                },
            }
        );
    };

    // Filter products including out of stock
    const allProducts = useMemo(() => {
        return products.filter((product) => {
            const matchesCategory =
                normalizedSelectedCategory === null ||
                Number(product.category_id) === normalizedSelectedCategory;
            const matchesSearch =
                !searchQuery ||
                product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                product.barcode?.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [products, normalizedSelectedCategory, searchQuery]);

    if (!activeCashierShift) {
        return (
            <>
                <Head title={t('cashierShifts.posBlockedTitle')} />

                <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl items-center justify-center px-4 py-10">
                    <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
                        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <IconWallet size={28} />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {t('cashierShifts.notOpenTitle')}
                        </h1>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            {t('cashierShifts.notOpenDescription')}
                        </p>

                        <div className="mt-6 grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('cashierShifts.openingBalance')}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={openingCashInput}
                                    onChange={(event) => setOpeningCashInput(event.target.value)}
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    placeholder="0"
                                />
                                {errors?.opening_cash && (
                                    <p className="mt-2 text-xs text-rose-500">
                                        {errors.opening_cash}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('common.labels.note')}
                                </label>
                                <input
                                    type="text"
                                    value={shiftNotesInput}
                                    onChange={(event) => setShiftNotesInput(event.target.value)}
                                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    placeholder={t('common.labels.optional')}
                                />
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                            {canOpenShift && (
                                <button
                                    type="button"
                                    onClick={handleOpenShift}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary-500 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-600"
                                >
                                    <IconWallet size={18} />
                                    <span>{t('cashierShifts.openNow')}</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => router.visit(route('cashier-shifts.index'))}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                <span>{t('cashierShifts.viewHistory')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title={t('transactions.title')} />

            <div className="flex h-[calc(100vh-4rem)] flex-col lg:flex-row">
                {/* Mobile Tab Switcher */}
                <div className="flex border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:hidden">
                    <button
                        onClick={() => setMobileView('products')}
                        className={`flex flex-1 items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
                            mobileView === 'products'
                                ? 'border-b-2 border-primary-500 text-primary-600'
                                : 'text-slate-500'
                        }`}
                    >
                        <IconShoppingCart size={18} />
                        <span>{t('products.title')}</span>
                    </button>
                    <button
                        onClick={() => setMobileView('cart')}
                        className={`relative flex flex-1 items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
                            mobileView === 'cart'
                                ? 'border-b-2 border-primary-500 text-primary-600'
                                : 'text-slate-500'
                        }`}
                    >
                        <IconReceipt size={18} />
                        <span className="relative inline-flex items-center gap-1">
                            {t('transactions.cart')}
                            {cartCount > 0 && (
                                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-500 px-1.5 text-[11px] font-bold text-white">
                                    {cartCount}
                                </span>
                            )}
                        </span>
                    </button>
                </div>

                {/* Left Panel - Products */}
                <div
                    data-tour="pos-products"
                    className={`flex-1 overflow-hidden bg-slate-100 dark:bg-slate-950 ${
                        mobileView !== 'products' ? 'hidden lg:flex lg:flex-col' : 'flex flex-col'
                    }`}
                >
                    <ProductGrid
                        products={allProducts}
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onCategoryChange={(categoryId) =>
                            setSelectedCategory(categoryId === null ? null : Number(categoryId))
                        }
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        onAddToCart={handleAddToCart}
                        addingProductId={addingProductId}
                        searchInputRef={searchInputRef}
                    />
                </div>

                {/* Right Panel - Cart & Payment */}
                <div
                    className={`flex min-h-0 w-full min-w-0 flex-col overflow-hidden border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:w-[420px] xl:w-[480px] ${
                        mobileView !== 'cart' ? 'hidden lg:flex' : 'flex'
                    }`}
                    style={{ height: 'calc(100vh - 4rem)' }}
                >
                    {/* Customer Select - Fixed */}
                    <div
                        data-tour="pos-customer"
                        className="min-w-0 flex-shrink-0 border-b border-slate-200 p-3 dark:border-slate-800"
                    >
                        <CustomerSelect
                            customers={sortedCustomers}
                            selected={selectedCustomer}
                            onSelect={setSelectedCustomer}
                            placeholder={t('transactions.selectCustomer')}
                            error={errors?.customer_id}
                            label={t('customers.title')}
                            tierOptions={loyaltyTierOptions}
                        />
                    </div>

                    {/* Held Transactions & Alerts */}
                    {heldCarts.length > 0 && (
                        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
                            <HeldTransactions
                                heldCarts={heldCarts}
                                hasActiveCart={carts.length > 0}
                            />
                        </div>
                    )}

                    {/* Cart Items - Scrollable */}
                    <div data-tour="pos-cart" className="min-h-0 flex-1 overflow-y-auto">
                        {/* Hold Button - at top of cart section */}
                        {carts.length > 0 && (
                            <div className="border-b border-slate-200 p-3 dark:border-slate-800">
                                <HoldButton
                                    hasItems={carts.length > 0}
                                    onHold={handleHoldCart}
                                    isHolding={isHolding}
                                />
                            </div>
                        )}

                        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
                            <div className="mb-3 flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    <IconShoppingCart size={16} />
                                    {t('transactions.cart')}
                                </h3>
                                {carts.length > 0 && (
                                    <span className="whitespace-nowrap rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-bold text-primary-700 dark:bg-primary-900/50 dark:text-primary-300">
                                        {t('transactions.itemCount', { count: cartCount })}
                                    </span>
                                )}
                            </div>

                            {carts.length > 0 ? (
                                <div className="max-h-[200px] space-y-2 overflow-y-auto pr-1">
                                    {carts.map((item) =>
                                        (() => {
                                            const pricingItem = pricingItemsByCartId[item.id];
                                            const effectiveLineTotal = Number(
                                                pricingItem?.line_total ?? item.price ?? 0
                                            );
                                            const effectiveUnitPrice = Number(
                                                pricingItem?.effective_unit_price ??
                                                    item.product?.sell_price ??
                                                    0
                                            );
                                            const baseUnitPrice = Number(
                                                pricingItem?.base_unit_price ??
                                                    item.product?.sell_price ??
                                                    0
                                            );
                                            const pricingRule = pricingItem?.pricing_rule;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className="group flex items-center gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/50"
                                                >
                                                    <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-700">
                                                        {item.product?.image ? (
                                                            <img
                                                                src={getProductImageUrl(
                                                                    item.product.image
                                                                )}
                                                                alt={item.product.title}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center">
                                                                <IconShoppingCart
                                                                    size={14}
                                                                    className="text-slate-400"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                                                            {item.product?.title || 'Produk'}
                                                        </p>
                                                        <div className="text-xs text-slate-500">
                                                            {pricingRule &&
                                                                effectiveUnitPrice <
                                                                    baseUnitPrice && (
                                                                    <p className="text-slate-400 line-through">
                                                                        {formatPrice(baseUnitPrice)}{' '}
                                                                        × {item.qty}
                                                                    </p>
                                                                )}
                                                            <p>
                                                                {formatPrice(effectiveUnitPrice)} ×{' '}
                                                                {item.qty}
                                                            </p>
                                                            {pricingRule && (
                                                                <p className="mt-0.5 text-[11px] font-medium text-rose-500">
                                                                    {pricingRule.name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            onClick={() =>
                                                                handleUpdateQty(
                                                                    item.id,
                                                                    Math.max(1, item.qty - 1)
                                                                )
                                                            }
                                                            disabled={item.qty <= 1}
                                                            className="flex h-6 w-6 items-center justify-center rounded bg-slate-200 text-xs text-slate-600 hover:bg-slate-300 disabled:opacity-50 dark:bg-slate-700 dark:text-slate-300"
                                                        >
                                                            -
                                                        </button>
                                                        <span className="w-6 text-center text-xs font-medium">
                                                            {item.qty}
                                                        </span>
                                                        <button
                                                            onClick={() =>
                                                                handleUpdateQty(
                                                                    item.id,
                                                                    item.qty + 1
                                                                )
                                                            }
                                                            className="flex h-6 w-6 items-center justify-center rounded bg-slate-200 text-xs text-slate-600 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300"
                                                        >
                                                            +
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                handleRemoveFromCart(item.id)
                                                            }
                                                            className="ml-1 flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-danger-50 hover:text-danger-500 dark:hover:bg-danger-950/50"
                                                        >
                                                            <IconTrash size={12} />
                                                        </button>
                                                    </div>
                                                    <p className="w-16 text-right text-xs font-semibold text-primary-600 dark:text-primary-400">
                                                        {formatPrice(effectiveLineTotal)}
                                                    </p>
                                                </div>
                                            );
                                        })()
                                    )}
                                </div>
                            ) : (
                                <div className="py-6 text-center">
                                    <IconShoppingCart
                                        size={32}
                                        className="mx-auto mb-2 text-slate-300 dark:text-slate-600"
                                    />
                                    <p className="text-sm text-slate-400">
                                        {t('transactions.cartEmpty')}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Payment Details - Scrollable */}
                        <div data-tour="pos-payment" className="space-y-4 p-3">
                            {/* Pay later toggle */}
                            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                        {t('transactions.payLater')}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {t('transactions.payLaterHint')}
                                    </p>
                                </div>
                                <label className="inline-flex cursor-pointer items-center">
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={payLater}
                                        onChange={(e) => {
                                            setPayLater(e.target.checked);
                                            if (e.target.checked) {
                                                setSelectedBankAccount(null);
                                                setPaymentMethod('cash');
                                            }
                                        }}
                                    />
                                    <span
                                        className={`flex h-6 w-11 items-center rounded-full bg-slate-300 p-1 transition ${
                                            payLater ? 'bg-primary-500' : ''
                                        }`}
                                    >
                                        <span
                                            className={`h-4 w-4 transform rounded-full bg-white shadow transition ${
                                                payLater ? 'translate-x-5' : ''
                                            }`}
                                        />
                                    </span>
                                </label>
                            </div>

                            {payLater && (
                                <div>
                                    <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                        {t('common.labels.dueDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={dueDate}
                                        onChange={(e) => setDueDate(e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900"
                                    />
                                </div>
                            )}

                            {/* Order details */}
                            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                    {t('transactions.orderDetails')}
                                </p>

                                <div>
                                    <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                        {t('transactions.orderType')}
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            {
                                                value: 'in_store',
                                                label: t('transactions.orderTypes.inStore'),
                                            },
                                            {
                                                value: 'takeaway',
                                                label: t('transactions.orderTypes.takeaway'),
                                            },
                                            {
                                                value: 'delivery',
                                                label: t('transactions.orderTypes.delivery'),
                                            },
                                        ].map((type) => (
                                            <button
                                                key={type.value}
                                                type="button"
                                                onClick={() => handleOrderTypeChange(type.value)}
                                                className={`min-h-10 rounded-lg px-1 py-2 text-xs font-semibold transition-all ${
                                                    orderType === type.value
                                                        ? 'bg-primary-500 text-white'
                                                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {type.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {isDelivery && (
                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t('transactions.shippingCost')}
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                                                Rp
                                            </span>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                value={shippingInput}
                                                onChange={(e) =>
                                                    setShippingInput(
                                                        e.target.value.replace(/[^\d]/g, '')
                                                    )
                                                }
                                                placeholder="0"
                                                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                            />
                                        </div>
                                        <div className="mt-2 grid grid-cols-4 gap-2">
                                            {[10000, 15000, 20000, 25000].map((amt) => (
                                                <button
                                                    key={amt}
                                                    type="button"
                                                    onClick={() => setShippingInput(String(amt))}
                                                    className={`min-h-9 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-all ${
                                                        Number(shippingInput) === amt
                                                            ? 'bg-primary-500 text-white'
                                                            : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                                                    }`}
                                                >
                                                    {formatPrice(amt)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                        {t('transactions.discountPercent')}
                                    </label>
                                    <div className="relative">
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                                            %
                                        </span>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            value={discountPercentInput}
                                            onChange={(e) =>
                                                setDiscountPercentInput(
                                                    e.target.value
                                                        .replace(/[^0-9.]/g, '')
                                                        .replace(/(\..*?)\./g, '$1')
                                                )
                                            }
                                            placeholder="0"
                                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-4 pr-8 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                        />
                                    </div>
                                    <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                                        {discountPercent > 0
                                            ? t('transactions.discountComputed', {
                                                  amount: formatPrice(discount),
                                              })
                                            : t('transactions.discountHint')}
                                    </p>
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                        {t('common.labels.note')}
                                    </label>
                                    <textarea
                                        value={orderNote}
                                        onChange={(e) => setOrderNote(e.target.value)}
                                        rows={2}
                                        maxLength={1000}
                                        placeholder={t('transactions.orderNotePlaceholder')}
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                    />
                                </div>
                            </div>

                            {/* Payment Method Selection */}
                            <div>
                                <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                    {t('common.labels.paymentMethod')}
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {paymentOptions.map((method) => (
                                        <button
                                            key={method.value}
                                            onClick={() =>
                                                !payLater && setPaymentMethod(method.value)
                                            }
                                            disabled={payLater}
                                            className={`flex items-center gap-2 rounded-xl border-2 p-3 transition-all ${
                                                paymentMethod === method.value && !payLater
                                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30'
                                                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                                            } ${payLater ? 'cursor-not-allowed opacity-50' : ''}`}
                                        >
                                            <div
                                                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                                                    paymentMethod === method.value && !payLater
                                                        ? 'bg-primary-500 text-white'
                                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                                }`}
                                            >
                                                {method.value === 'cash' ? (
                                                    <IconCash size={16} />
                                                ) : method.value === 'bank_transfer' ? (
                                                    <IconBuildingBank size={16} />
                                                ) : (
                                                    <IconCreditCard size={16} />
                                                )}
                                            </div>
                                            <div className="text-left">
                                                <p
                                                    className={`text-sm font-semibold ${
                                                        paymentMethod === method.value
                                                            ? 'text-primary-700 dark:text-primary-300'
                                                            : 'text-slate-700 dark:text-slate-300'
                                                    }`}
                                                >
                                                    {method.label}
                                                </p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Bank Selector - Only for bank_transfer */}
                            {paymentMethod === 'bank_transfer' &&
                                bankAccounts.length > 0 &&
                                !payLater && (
                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t('transactions.destinationAccount')}
                                        </label>
                                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            {bankAccounts.map((bank) => {
                                                const isActive =
                                                    selectedBankAccount?.id === bank.id;
                                                return (
                                                    <button
                                                        key={bank.id}
                                                        onClick={() => setSelectedBankAccount(bank)}
                                                        className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-colors ${
                                                            isActive
                                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30'
                                                                : 'border-slate-200 hover:border-primary-200 dark:border-slate-700 dark:hover:border-primary-800'
                                                        }`}
                                                    >
                                                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                                            {bank.logo_url ? (
                                                                <img
                                                                    src={bank.logo_url}
                                                                    alt={bank.bank_name}
                                                                    className="max-h-full max-w-full object-contain"
                                                                />
                                                            ) : (
                                                                <IconBuildingBank
                                                                    size={18}
                                                                    className="text-slate-500"
                                                                />
                                                            )}
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                                                {bank.bank_name}
                                                            </p>
                                                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                                                {bank.account_number}
                                                            </p>
                                                            <p className="text-[11px] text-slate-500 dark:text-slate-500">
                                                                a.n. {bank.account_name}
                                                            </p>
                                                        </div>
                                                        {isActive && (
                                                            <span className="text-[11px] font-semibold text-primary-600">
                                                                {t('transactions.selected')}
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                            {/* Cash payment stays next to its quick amount actions. */}
                            {isCashPayment && (
                                <div className="space-y-3 rounded-2xl border border-primary-100 bg-primary-50/50 p-3 dark:border-primary-900/50 dark:bg-primary-950/20">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                                {t('transactions.cashPayment')}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t('transactions.billTotal', {
                                                    amount: formatPrice(payable),
                                                })}
                                            </p>
                                        </div>
                                        {cash < payable && payable > 0 && (
                                            <span className="text-right text-xs font-semibold text-amber-600 dark:text-amber-400">
                                                {t('transactions.shortBy', {
                                                    amount: formatPrice(payable - cash),
                                                })}
                                            </span>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t('transactions.cashAmount')}
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                                                Rp
                                            </span>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                value={cashInput}
                                                onChange={(e) =>
                                                    setCashInput(
                                                        e.target.value.replace(/[^\d]/g, '')
                                                    )
                                                }
                                                placeholder="0"
                                                className="h-12 w-full rounded-xl border border-primary-200 bg-white pl-10 pr-4 text-lg font-semibold text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-primary-800 dark:bg-slate-900 dark:text-slate-200"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-2 flex items-center justify-between">
                                            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t('transactions.quickAmounts')}
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setCashInput(String(payable))}
                                                className="text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                            >
                                                {t('transactions.exactAmount')}
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                            {quickCashAmounts.map((amount) => (
                                                <button
                                                    key={amount}
                                                    type="button"
                                                    onClick={() => setCashInput(String(amount))}
                                                    className={`min-h-10 rounded-lg px-1 py-2 text-xs font-semibold transition-all ${
                                                        Number(cashInput) === amount
                                                            ? 'bg-primary-500 text-white'
                                                            : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                                                    }`}
                                                >
                                                    {formatPrice(amount)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div
                                        className={`flex items-center justify-between rounded-xl p-3 ${
                                            cash >= payable && payable > 0
                                                ? 'bg-success-100/70 dark:bg-success-950/30'
                                                : 'bg-white/70 dark:bg-slate-900/50'
                                        }`}
                                    >
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t('transactions.change')}
                                        </span>
                                        <span
                                            className={`text-lg font-bold ${
                                                cash >= payable && payable > 0
                                                    ? 'text-success-600 dark:text-success-400'
                                                    : 'text-slate-400'
                                            }`}
                                        >
                                            {formatPrice(Math.max(cash - payable, 0))}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Discount Input */}
                            {promoDiscount > 0 && (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                                                {t('transactions.promoAutoActive')}
                                            </p>
                                            <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
                                                {t('transactions.promoAutoHint')}
                                            </p>
                                        </div>
                                        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                                            -{formatPrice(promoDiscount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {selectedCustomer?.is_loyalty_member && (
                                <div className="rounded-xl border border-primary-200 bg-primary-50 p-3 dark:border-primary-900/40 dark:bg-primary-950/20">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                                {t('transactions.loyaltyMember')}
                                            </p>
                                            <p className="text-xs text-primary-600/80 dark:text-primary-400/80">
                                                {t('transactions.loyaltySummary', {
                                                    tier: selectedCustomer.loyalty_tier,
                                                    points:
                                                        pricingPreview?.summary
                                                            ?.available_loyalty_points ?? 0,
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {selectedCustomer?.is_loyalty_member && (
                                <div>
                                    <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                        {t('transactions.redeemPoints')}
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={redeemPointsInput}
                                        onChange={(e) =>
                                            setRedeemPointsInput(
                                                e.target.value.replace(/[^\d]/g, '')
                                            )
                                        }
                                        placeholder={t('transactions.maxPoints', {
                                            points:
                                                pricingPreview?.summary?.available_loyalty_points ??
                                                0,
                                        })}
                                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900"
                                    />
                                </div>
                            )}

                            {selectedCustomer?.is_loyalty_member &&
                                (pricingPreview?.eligible_vouchers || []).length > 0 && (
                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t('vouchers.customerVoucher')}
                                        </label>
                                        <Select
                                            value={selectedVoucherId}
                                            onChange={(value) => setSelectedVoucherId(value)}
                                            options={[
                                                {
                                                    value: '',
                                                    label: t('vouchers.none'),
                                                },
                                                ...(pricingPreview?.eligible_vouchers || []).map(
                                                    (voucher) => ({
                                                        value: voucher.id,
                                                        label: `${voucher.code} - ${voucher.name}`,
                                                    })
                                                ),
                                            ]}
                                            className="w-full"
                                        />
                                    </div>
                                )}
                        </div>
                    </div>

                    {/* Summary & Submit - Fixed at bottom */}
                    <div className="flex-shrink-0 border-t border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/80">
                        {/* Summary Row */}
                        <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="text-slate-500">{t('transactions.baseSubtotal')}</span>
                            <span className="font-medium">{formatPrice(baseSubtotal)}</span>
                        </div>
                        {promoDiscount > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">
                                    {t('transactions.promoAuto')}
                                </span>
                                <span className="text-emerald-600">
                                    -{formatPrice(promoDiscount)}
                                </span>
                            </div>
                        )}
                        {(pricingPreview?.applied_groups || []).length > 0 && (
                            <div className="mb-3 rounded-xl border border-slate-200 bg-white/70 p-2 dark:border-slate-700 dark:bg-slate-900/60">
                                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('transactions.activePromoGroups')}
                                </div>
                                <div className="space-y-1.5">
                                    {(pricingPreview?.applied_groups || []).map((group) => (
                                        <div
                                            key={group.key}
                                            className="flex items-center justify-between text-xs"
                                        >
                                            <span className="truncate pr-3 text-slate-600 dark:text-slate-300">
                                                {group.label}
                                            </span>
                                            <span className="font-medium text-emerald-600">
                                                -{formatPrice(group.discount_total)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {voucherDiscount > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">{t('vouchers.title')}</span>
                                <span className="text-primary-600">
                                    -{formatPrice(voucherDiscount)}
                                </span>
                            </div>
                        )}
                        {loyaltyDiscount > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">
                                    {t('transactions.redeemPoints')}
                                </span>
                                <span className="text-primary-600">
                                    -{formatPrice(loyaltyDiscount)}
                                </span>
                            </div>
                        )}
                        {discount > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">
                                    {t('transactions.manualDiscount')}
                                </span>
                                <span className="text-danger-500">-{formatPrice(discount)}</span>
                            </div>
                        )}
                        {shipping > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">{t('transactions.shipping')}</span>
                                <span className="font-medium">+{formatPrice(shipping)}</span>
                            </div>
                        )}
                        {taxTotal > 0 && (
                            <div className="mb-2 flex items-center justify-between text-sm">
                                <span className="text-slate-500">{t('transactions.tax')}</span>
                                <span className="font-medium">+{formatPrice(taxTotal)}</span>
                            </div>
                        )}
                        <div className="mb-3 flex items-center justify-between">
                            <span className="font-semibold text-slate-800 dark:text-white">
                                {t('transactions.total')}
                            </span>
                            <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                                {formatPrice(payable)}
                            </span>
                        </div>

                        {paymentMethod === 'cash' &&
                            !payLater &&
                            cash >= payable &&
                            payable > 0 && (
                                <div className="mb-3 flex items-center justify-between rounded-lg bg-success-50 p-2 dark:bg-success-950/30">
                                    <span className="text-sm text-success-700 dark:text-success-400">
                                        {t('transactions.change')}
                                    </span>
                                    <span className="font-bold text-success-600">
                                        {formatPrice(cash - payable)}
                                    </span>
                                </div>
                            )}

                        {/* Submit Button - Always visible */}
                        <button
                            onClick={handleSubmitTransaction}
                            disabled={
                                !carts.length ||
                                !selectedCustomer ||
                                (!payLater && paymentMethod === 'cash' && cash < payable) ||
                                isLoadingPricing ||
                                isSubmitting
                            }
                            className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
                                carts.length &&
                                selectedCustomer &&
                                (paymentMethod !== 'cash' || cash >= payable) &&
                                !isLoadingPricing
                                    ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30 hover:from-primary-600 hover:to-primary-700'
                                    : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-800'
                            }`}
                        >
                            {isSubmitting || isLoadingPricing ? (
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            ) : (
                                <>
                                    <IconReceipt size={18} />
                                    <span>
                                        {!carts.length
                                            ? t('transactions.cartEmpty')
                                            : !selectedCustomer
                                              ? t('transactions.selectCustomer')
                                              : paymentMethod === 'cash' && cash < payable
                                                ? t('transactions.shortBy', {
                                                      amount: formatPrice(payable - cash),
                                                  })
                                                : isLoadingPricing
                                                  ? t('transactions.calculatingPromo')
                                                  : t('transactions.completeTransaction')}
                                    </span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Numpad Modal */}
            <NumpadModal
                isOpen={numpadOpen}
                onClose={() => setNumpadOpen(false)}
                onConfirm={handleNumpadConfirm}
                title={t('transactions.paymentAmount')}
                initialValue={Number(cashInput) || 0}
                isCurrency={true}
            />

            {/* Keyboard Shortcuts Help */}
            {showShortcuts && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-slate-900/60"
                        onClick={() => setShowShortcuts(false)}
                    />
                    <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
                        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-white">
                            <IconKeyboard size={24} />
                            {t('transactions.keyboardShortcuts')}
                        </h3>
                        <div className="space-y-3">
                            {[
                                ['F1', t('transactions.shortcuts.numpad')],
                                ['F2', t('transactions.shortcuts.checkout')],
                                ['F3', t('transactions.shortcuts.toggleView')],
                                ['F4', t('transactions.shortcuts.help')],
                                ['Esc', t('transactions.shortcuts.close')],
                            ].map(([key, desc]) => (
                                <div key={key} className="flex items-center justify-between">
                                    <span className="text-slate-600 dark:text-slate-400">
                                        {desc}
                                    </span>
                                    <kbd className="rounded bg-slate-100 px-2 py-1 font-mono text-sm font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        {key}
                                    </kbd>
                                </div>
                            ))}
                        </div>
                        <button
                            onClick={() => setShowShortcuts(false)}
                            className="mt-6 w-full rounded-xl bg-primary-500 py-2.5 font-medium text-white hover:bg-primary-600"
                        >
                            {t('common.ui.close')}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

Index.layout = (page) => <POSLayout children={page} />;
