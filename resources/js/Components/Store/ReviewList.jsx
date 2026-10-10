import { useTranslation } from 'react-i18next';
import { IconStar } from '@tabler/icons-react';

export default function ReviewList({ reviews }) {
    const { t } = useTranslation();

    const renderStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <IconStar
                    key={i}
                    className={`h-4 w-4 ${
                        i <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                    }`}
                />
            );
        }
        return stars;
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    return (
        <div className="space-y-4">
            {reviews.map((review) => (
                <div
                    key={review.id}
                    className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
                >
                    <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-600 dark:bg-primary-900 dark:text-primary-400">
                                {review.user?.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                                <p className="font-semibold text-slate-900 dark:text-white">
                                    {review.user?.name || t('store.reviews.anonymous')}
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {formatDate(review.created_at)}
                                </p>
                            </div>
                        </div>
                        <div className="flex">{renderStars(review.rating)}</div>
                    </div>
                    {review.comment && (
                        <p className="mt-2 text-slate-600 dark:text-slate-300">{review.comment}</p>
                    )}
                </div>
            ))}
        </div>
    );
}
