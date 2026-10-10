<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Transaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class StoreReviewController extends Controller
{
    /**
     * Store a product review.
     */
    public function store(Request $request, Product $product): RedirectResponse
    {
        $user = $request->user();

        // Validate: user must have purchased this product
        if (! $user->hasPurchasedProduct($product->id)) {
            return back()->with('error', 'Anda harus membeli produk ini terlebih dahulu sebelum memberikan ulasan.');
        }

        // Validate: user hasn't reviewed this product yet
        if ($user->hasReviewedProduct($product->id)) {
            return back()->with('error', 'Anda sudah memberikan ulasan untuk produk ini.');
        }

        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        // Find a confirmed transaction (processing / shipped / completed) that
        // contains this product — "admin confirmed" is the review gate.
        $transaction = Transaction::where('customer_id', $user->customer?->id)
            ->where('order_type', 'online')
            ->whereIn('status', [
                Transaction::STATUS_PROCESSING,
                Transaction::STATUS_SHIPPED,
                Transaction::STATUS_COMPLETED,
            ])
            ->whereHas('details', function ($query) use ($product) {
                $query->where('product_id', $product->id);
            })
            ->first();

        ProductReview::create([
            'product_id' => $product->id,
            'user_id' => $user->id,
            'transaction_id' => $transaction?->id,
            'rating' => $validated['rating'],
            'comment' => $validated['comment'] ?? null,
        ]);

        return back()->with('success', 'Terima kasih! Ulasan Anda telah disimpan.');
    }
}
