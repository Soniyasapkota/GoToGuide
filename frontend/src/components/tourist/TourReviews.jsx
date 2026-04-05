import { useState, useEffect } from 'react';
import { Star, User, ChevronDown, ChevronUp } from 'lucide-react';
import axios from '../../config/axiosConfig';

const StarDisplay = ({ rating, size = 'sm' }) => {
  const starSize = size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-5 h-5' : 'w-6 h-6';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${starSize} ${star <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-100'}`}
        />
      ))}
    </div>
  );
};

const RatingBar = ({ label, count, total }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-600 w-12">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
        <div
          className="bg-amber-400 h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm text-gray-500 w-6 text-right">{count}</span>
    </div>
  );
};

const TourReviews = ({ tourId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!tourId) return;
    axios.get(`/api/reviews/tour/${tourId}`)
      .then(res => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [tourId]);

  if (loading) {
    return (
      <section className="bg-white rounded-2xl p-8 shadow">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-48" />
          <div className="h-4 bg-gray-100 rounded w-full" />
          <div className="h-4 bg-gray-100 rounded w-3/4" />
        </div>
      </section>
    );
  }

  if (!data || data.totalReviews === 0) {
    return (
      <section className="bg-white rounded-2xl p-8 shadow">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
          Reviews
        </h2>
        <div className="text-center py-8 text-gray-500">
          <Star className="w-12 h-12 text-gray-200 fill-gray-100 mx-auto mb-3" />
          <p className="font-medium">No reviews yet</p>
          <p className="text-sm mt-1">Be the first to review this tour!</p>
        </div>
      </section>
    );
  }

  const { reviews, averageRating, totalReviews, breakdown } = data;
  const displayed = showAll ? reviews : reviews.slice(0, 4);

  return (
    <section className="bg-white rounded-2xl p-8 shadow">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
        Reviews
      </h2>

      {/* Summary */}
      <div className="flex flex-col md:flex-row gap-8 mb-8 pb-8 border-b border-gray-100">
        {/* Big number */}
        <div className="text-center flex-shrink-0">
          <div className="text-6xl font-extrabold text-gray-900 leading-none mb-2">
            {averageRating.toFixed(1)}
          </div>
          <StarDisplay rating={Math.round(averageRating)} size="md" />
          <p className="text-sm text-gray-500 mt-2">{totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</p>
        </div>

        {/* Bars */}
        {breakdown && (
          <div className="flex-1 space-y-2">
            {[5, 4, 3, 2, 1].map(star => (
              <RatingBar
                key={star}
                label={`${star}★`}
                count={breakdown[star] || 0}
                total={totalReviews}
              />
            ))}
          </div>
        )}
      </div>

      {/* Review Cards */}
      <div className="space-y-6">
        {displayed.map((review) => (
          <div key={review.id} className="border-b border-gray-50 pb-6 last:border-0 last:pb-0">
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {review.tourist?.profileImage ? (
                  <img src={review.tourist.profileImage} alt={review.tourist.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-orange-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-semibold text-gray-900">{review.tourist?.name || 'Anonymous'}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(review.createdAt).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric'
                    })}
                  </span>
                </div>
                <StarDisplay rating={review.rating} size="sm" />
                {review.comment && (
                  <p className="mt-2 text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Show More / Less */}
      {totalReviews > 4 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-6 w-full flex items-center justify-center gap-2 py-3 border-2 border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
        >
          {showAll ? (
            <><ChevronUp className="w-4 h-4" /> Show Less</>
          ) : (
            <><ChevronDown className="w-4 h-4" /> Show All {totalReviews} Reviews</>
          )}
        </button>
      )}
    </section>
  );
};

export { StarDisplay };
export default TourReviews;