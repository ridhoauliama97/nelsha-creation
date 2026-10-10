<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreApiController extends Controller
{
    /**
     * Public, guest-readable catalogue of published products (readonly).
     */
    public function products(Request $request): JsonResponse
    {
        $query = Product::published()
            ->with(['category', 'reviews'])
            ->withCount('reviews')
            ->withAvg('reviews', 'rating');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        }

        match ($request->input('sort', 'latest')) {
            'price_low' => $query->orderBy('sell_price'),
            'price_high' => $query->orderByDesc('sell_price'),
            'best_selling' => $query->orderByDesc('sold_count'),
            'top_rated' => $query->orderByDesc('reviews_avg_rating'),
            default => $query->latest(),
        };

        $products = $query->paginate(min((int) $request->input('per_page', 15), 100))->withQueryString();

        return response()->json([
            'data' => ProductResource::collection($products->items()),
            'meta' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
                'from' => $products->firstItem(),
                'to' => $products->lastItem(),
            ],
        ]);
    }

    /**
     * Public product detail with reviews (published products only).
     */
    public function product(Product $product): JsonResponse
    {
        abort_unless($product->is_published, 404);

        $product->load(['category']);

        $reviews = $product->reviews()->with('user')->latest()->paginate(
            min((int) request()->input('per_page', 10), 50)
        );

        return response()->json([
            'data' => (new ProductResource($product))->resolve(request())
                + [
                    'rating_average' => round((float) ($product->reviews()->avg('rating') ?? 0), 1),
                    'reviews_count' => $product->reviews()->count(),
                    'reviews' => $reviews->through(fn ($review) => [
                        'id' => $review->id,
                        'rating' => (int) $review->rating,
                        'comment' => $review->comment,
                        'user' => [
                            'id' => $review->user?->id,
                            'name' => $review->user?->name,
                        ],
                        'created_at' => optional($review->created_at)->toISOString(),
                    ]),
                    'reviews_meta' => [
                        'current_page' => $reviews->currentPage(),
                        'last_page' => $reviews->lastPage(),
                        'total' => $product->reviews()->count(),
                    ],
                ],
        ]);
    }
}
