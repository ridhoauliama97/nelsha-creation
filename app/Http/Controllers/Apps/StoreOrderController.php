<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Services\AuditLogService;
use App\Services\StockMutationService;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StoreOrderController extends Controller
{
    private const TRANSITIONS = [
        Transaction::STATUS_PENDING => [Transaction::STATUS_PROCESSING, Transaction::STATUS_CANCELLED],
        Transaction::STATUS_PROCESSING => [Transaction::STATUS_SHIPPED, Transaction::STATUS_CANCELLED],
        Transaction::STATUS_SHIPPED => [Transaction::STATUS_COMPLETED],
        Transaction::STATUS_COMPLETED => [],
        Transaction::STATUS_CANCELLED => [],
    ];

    private const NOTIFIABLE_STATUSES = [
        Transaction::STATUS_PROCESSING,
        Transaction::STATUS_SHIPPED,
        Transaction::STATUS_COMPLETED,
        Transaction::STATUS_CANCELLED,
    ];

    public function __construct(
        private readonly StockMutationService $stockMutationService,
        private readonly AuditLogService $auditLogService,
        private readonly WhatsAppService $whatsAppService
    ) {}

    /**
     * List online orders with fulfilment summary.
     */
    public function index(Request $request): Response
    {
        $query = Transaction::online()
            ->with(['details.product', 'customer', 'bankAccount'])
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->input('search');
                $q->where(function ($inner) use ($search) {
                    $inner->where('invoice', 'like', "%{$search}%")
                        ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')));

        $status = $request->input('status');
        if ($status === 'unpaid') {
            $query->where('status', '!=', Transaction::STATUS_CANCELLED)->unpaid();
        }

        $orders = $query->latest()->paginate($this->perPage())->withQueryString();
        $summary = [
            'total' => Transaction::online()->count(),
            'pending' => Transaction::online()->where('status', Transaction::STATUS_PENDING)->count(),
            'processing' => Transaction::online()->where('status', Transaction::STATUS_PROCESSING)->count(),
            'shipped' => Transaction::online()->where('status', Transaction::STATUS_SHIPPED)->count(),
            'completed' => Transaction::online()->where('status', Transaction::STATUS_COMPLETED)->count(),
            'cancelled' => Transaction::online()->where('status', Transaction::STATUS_CANCELLED)->count(),
            'unpaid_amount' => (int) Transaction::online()
                ->unpaid()
                ->where('status', '!=', Transaction::STATUS_CANCELLED)
                ->sum('grand_total'),
        ];

        return Inertia::render('Dashboard/StoreOrders/Index', [
            'orders' => $orders,
            'summary' => $summary,
            'filters' => [
                'search' => $request->input('search', ''),
                'status' => $status ?? '',
            ],
        ]);
    }

    /**
     * Transition an online order to its next fulfilment status. Cancelling
     * restores stock (dual-write + lockForUpdate) and rolls back sold counts.
     */
    public function updateStatus(Request $request, Transaction $transaction)
    {
        abort_unless($transaction->order_type === 'online', 404);

        $validated = $request->validate([
            'status' => 'required|in:'.implode(',', array_keys(self::TRANSITIONS)),
        ]);

        $next = $validated['status'];
        $allowed = self::TRANSITIONS[$transaction->status] ?? [];

        abort_unless(in_array($next, $allowed, true), 422, 'Transisi status tidak valid.');

        $previous = $transaction->status;

        DB::transaction(function () use ($transaction, $next) {
            if ($next !== Transaction::STATUS_CANCELLED) {
                $transaction->update(['status' => $next]);

                return;
            }

            // Cancel: lock each affected pivot row and restore the stock the
            // checkout took. The global aggregate moves in the same transaction.
            $transaction->details->each(function (TransactionDetail $detail) use ($transaction) {
                $product = $detail->product()->lockForUpdate()->first();
                if (! $product) {
                    return;
                }

                $qty = (int) $detail->qty;

                $warehouse = $product->warehouses()
                    ->wherePivot('warehouse_id', $transaction->warehouse_id)
                    ->lockForUpdate()
                    ->first();

                $before = (int) $product->stock;
                $product->forceFill(['stock' => $before + $qty])->save();
                $product->decrement('sold_count', $qty);

                if ($warehouse?->pivot) {
                    $warehouse->pivot->increment('stock', $qty);
                }

                $this->stockMutationService->recordOnlineOrderRestock(
                    $product,
                    $transaction,
                    $qty,
                    $before,
                    $before + $qty,
                    auth()->id()
                );
            });

            $transaction->update(['status' => $next]);
        });

        $this->auditLogService->log(
            event: 'store_orders.status_changed',
            module: 'store-orders',
            auditable: $transaction,
            description: "Status pesanan online {$transaction->invoice} diubah {$previous} → {$next}.",
            before: ['status' => $previous],
            after: ['status' => $next]
        );

        $this->notifyCustomer($transaction, $next);

        return back()->with('success', "Status pesanan {$transaction->invoice} diperbarui.");
    }

    /**
     * Best-effort WhatsApp push when the gateway is configured. A failed or
     * absent gateway must never block the admin's fulfilment action.
     */
    private function notifyCustomer(Transaction $transaction, string $status): void
    {
        if (! in_array($status, self::NOTIFIABLE_STATUSES, true)) {
            return;
        }

        $customer = $transaction->customer;
        $phone = $customer?->no_telp;

        if (! $this->whatsAppService->isAvailable() || blank($phone)) {
            return;
        }

        $message = trans('storeOrders.wa.intro', ['invoice' => $transaction->invoice])."\n\n".trans('storeOrders.wa.statusLine', [
            'invoice' => $transaction->invoice,
            'status' => trans("storeOrders.statuses.{$status}"),
        ]);

        if ($status !== Transaction::STATUS_CANCELLED) {
            $message .= "\n\n".trans('storeOrders.wa.orderLine', [
                'total' => number_format((int) $transaction->grand_total, 0, ',', '.'),
            ]);
        }

        try {
            $this->whatsAppService->send($phone, $message);
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
