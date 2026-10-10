<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StoreOrderController extends Controller
{
    /**
     * Display order history for the authenticated user.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $orders = Transaction::where('customer_id', $user->customer?->id)
            ->where('order_type', 'online')
            ->with(['details.product', 'bankAccount'])
            ->latest()
            ->paginate(10);

        return Inertia::render('Store/OrderHistory', [
            'orders' => $orders,
        ]);
    }

    /**
     * Display order detail.
     */
    public function show(string $invoice): Response
    {
        $user = auth()->user();

        $transaction = Transaction::where('invoice', $invoice)
            ->where('customer_id', $user->customer?->id)
            ->where('order_type', 'online')
            ->with(['details.product', 'bankAccount', 'customer'])
            ->firstOrFail();

        // Check if user can review any product in this order
        $canReview = $transaction->canBeReviewed();
        $reviewableProducts = [];

        if ($canReview) {
            foreach ($transaction->details as $detail) {
                $hasReviewed = $user->reviews()
                    ->where('product_id', $detail->product_id)
                    ->exists();

                if (! $hasReviewed) {
                    $reviewableProducts[] = [
                        'product_id' => $detail->product_id,
                        'title' => $detail->product->title,
                        'image' => $detail->product->image,
                    ];
                }
            }
        }

        return Inertia::render('Store/OrderDetail', [
            'transaction' => $transaction,
            'canReview' => $canReview,
            'reviewableProducts' => $reviewableProducts,
        ]);
    }
}
