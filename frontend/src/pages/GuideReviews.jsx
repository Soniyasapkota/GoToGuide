import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Star, User, TrendingUp, MessageSquare } from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';

const StarDisplay = ({ rating, size = 'sm' }) => {
  const s = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`${s} ${star <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-100'}`} />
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
        <div className="bg-amber-400 h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm text-gray-500 w-6 text-right">{count}</span>
    </div>
  );
};

const GuideReviews = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | 1-5

  useEffect(() => {
    if (!user?.id) return;
    axios.get(`/api/reviews/guide/${user.id}`)
      .then(res => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = data?.reviews?.filter(r =>
    filter === 'all' ? true : r.rating === parseInt(filter)
  ) || [];

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-5xl mx-auto px-4">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">My Reviews & Ratings</h1>

          {!data || data.totalReviews === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <Star className="w-20 h-20 text-gray-200 fill-gray-100 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Reviews Yet</h3>
              <p className="text-gray-600">Reviews from tourists will appear here once your tours are completed.</p>
            </div>
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-2xl shadow p-6 text-center">
                  <div className="text-5xl font-extrabold text-gray-900 mb-2">
                    {data.averageRating.toFixed(1)}
                  </div>
                  <StarDisplay rating={Math.round(data.averageRating)} size="md" />
                  <p className="text-sm text-gray-500 mt-2">Average Rating</p>
                </div>

                <div className="bg-white rounded-2xl shadow p-6 text-center">
                  <div className="text-5xl font-extrabold text-orange-600 mb-2">
                    {data.totalReviews}
                  </div>
                  <div className="flex justify-center mb-2">
                    <MessageSquare className="w-6 h-6 text-orange-400" />
                  </div>
                  <p className="text-sm text-gray-500">Total Reviews</p>
                </div>

                <div className="bg-white rounded-2xl shadow p-6 text-center">
                  <div className="text-5xl font-extrabold text-green-600 mb-2">
                    {data.breakdown ? data.breakdown[5] || 0 : 0}
                  </div>
                  <div className="flex justify-center mb-2">
                    <TrendingUp className="w-6 h-6 text-green-400" />
                  </div>
                  <p className="text-sm text-gray-500">5-Star Reviews</p>
                </div>
              </div>

              {/* Rating Breakdown */}
              {data.breakdown && (
                <div className="bg-white rounded-2xl shadow p-6 mb-8">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Rating Breakdown</h2>
                  <div className="space-y-3">
                    {[5, 4, 3, 2, 1].map(star => (
                      <RatingBar
                        key={star}
                        label={`${star}★`}
                        count={data.breakdown[star] || 0}
                        total={data.totalReviews}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Filter */}
              <div className="bg-white rounded-xl shadow p-2 mb-6 flex gap-2 flex-wrap">
                {['all', '5', '4', '3', '2', '1'].map(val => (
                  <button
                    key={val}
                    onClick={() => setFilter(val)}
                    className={`flex-1 min-w-[60px] px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                      filter === val ? 'bg-orange-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {val === 'all' ? 'All' : `${val}★`}
                  </button>
                ))}
              </div>

              {/* Reviews List */}
              <div className="space-y-4">
                {filtered.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow p-8 text-center text-gray-500">
                    No reviews matching this filter.
                  </div>
                ) : (
                  filtered.map(review => (
                    <div key={review.id} className="bg-white rounded-2xl shadow p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {review.tourist?.profileImage ? (
                            <img src={review.tourist.profileImage} alt={review.tourist.name} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-6 h-6 text-orange-600" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                            <span className="font-bold text-gray-900">{review.tourist?.name}</span>
                            <span className="text-xs text-gray-400">
                              {new Date(review.createdAt).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric', year: 'numeric'
                              })}
                            </span>
                          </div>
                          <StarDisplay rating={review.rating} />
                          {review.tour && (
                            <p className="text-xs text-orange-600 font-medium mt-1">
                              {review.tour.title} · {review.tour.destination}
                            </p>
                          )}
                          {review.comment && (
                            <p className="mt-2 text-gray-700 text-sm leading-relaxed">"{review.comment}"</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default GuideReviews;