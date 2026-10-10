<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    /**
     * Display the store homepage with published products.
     */
    public function index(Request $request): Response
    {
        $query = Product::published()
            ->with(['category', 'warehouses'])
            ->withCount('reviews')
            ->withAvg('reviews', 'rating');

        // Search
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        // Category filter
        if ($request->filled('category')) {
            $query->where('category_id', $request->input('category'));
        }

        // Sort
        $sort = $request->input('sort', 'latest');
        match ($sort) {
            'price_low' => $query->orderBy('sell_price', 'asc'),
            'price_high' => $query->orderBy('sell_price', 'desc'),
            'best_selling' => $query->orderBy('sold_count', 'desc'),
            'top_rated' => $query->orderByDesc('reviews_avg_rating'),
            default => $query->latest(),
        };

        $products = $query->paginate(12)->withQueryString();

        $categories = Category::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Store/Index', [
            'products' => $products,
            'categories' => $categories,
            'cartCount' => count(session()->get('store_cart', [])),
            'filters' => [
                'search' => $request->input('search', ''),
                'category' => $request->input('category', ''),
                'sort' => $sort,
            ],
        ]);
    }

    /**
     * Display a single product with reviews.
     */
    public function show(Product $product): Response
    {
        abort_unless($product->is_published, 404);

        $product->load(['category', 'warehouses', 'reviews.user']);

        $reviews = $product->reviews()
            ->with('user')
            ->latest()
            ->paginate(10);

        // Related products (same category, published, exclude current)
        $relatedProducts = Product::published()
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->with('category')
            ->limit(4)
            ->get();

        // Check if current user can review
        $canReview = false;
        $userReview = null;
        if (auth()->check()) {
            $user = auth()->user();
            $canReview = $user->hasPurchasedProduct($product->id) && ! $user->hasReviewedProduct($product->id);
            $userReview = $user->reviews()->where('product_id', $product->id)->first();
        }

        return Inertia::render('Store/Product', [
            'product' => $product,
            'reviews' => $reviews,
            'relatedProducts' => $relatedProducts,
            'canReview' => $canReview,
            'userReview' => $userReview,
            'averageRating' => $product->averageRating(),
            'reviewCount' => $product->reviewCount(),
            'cartCount' => count(session()->get('store_cart', [])),
        ]);
    }
}
