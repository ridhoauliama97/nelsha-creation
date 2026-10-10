import { useTranslation } from 'react-i18next';
import { router } from '@inertiajs/react';
import { IconStar } from '@tabler/icons-react';
import { useState } from 'react';

export default function ReviewForm({ productId }) {
    const { t } = useTranslation();
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (rating === 0) return;

        setSubmitting(true);
        router.post(
            route('store.review.store', productId),
            {
                rating,
                comment,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRating(0);
                    setComment('');
                    setSubmitting(false);
                },
                onError: () => {
                    setSubmitting(false);
                },
            }
        );
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800"
        >
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                {t('store.reviews.writeReview')}
            </h3>

            {/* Star Rating */}
            <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('store.reviews.rating')}
                </label>
                <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                            className="focus:outline-none"
                        >
                            <IconStar
                                className={`h-8 w-8 ${
                                    star <= (hoveredRating || rating)
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300 dark:text-slate-600'
                                }`}
                            />
                        </button>
                    ))}
                </div>
            </div>

            {/* Comment */}
            <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('store.reviews.comment')}
                </label>
                <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                    maxLength={1000}
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    placeholder={t('store.reviews.commentPlaceholder')}
                />
            </div>

            {/* Submit */}
            <button
                type="submit"
                disabled={rating === 0 || submitting}
                className="rounded-lg bg-primary-600 px-6 py-2 text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {submitting ? t('store.reviews.submitting') : t('store.reviews.submit')}
            </button>
        </form>
    );
}
