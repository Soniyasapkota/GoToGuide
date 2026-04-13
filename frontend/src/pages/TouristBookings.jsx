import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Calendar, MapPin, Users, Clock, AlertCircle,
  CheckCircle, XCircle, MessageCircle, Star, RefreshCw
} from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import toast from 'react-hot-toast';
import ReviewModal from '../components/tourist/ReviewModal';
import { DualPrice, formatNPR, formatUSD } from '../utils/currency';

const StarDisplay = ({ rating, size = 'sm' }) => {
  const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${starSize} ${star <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300 fill-gray-100'}`}
        />
      ))}
    </div>
  );
};

const TouristBookings = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewedBookings, setReviewedBookings] = useState({});
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  useEffect(() => {
    fetchBookings();
    if (location.state?.message) {
      toast.success(location.state.message);
    }
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/my-bookings');
      const bookingList = response.data.data.bookings;
      setBookings(bookingList);

      const completedBookings = bookingList.filter(b => b.status === 'COMPLETED');
      await fetchReviewStatuses(completedBookings);
    } catch (error) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewStatuses = async (completedBookings) => {
    const reviewMap = {};
    await Promise.all(
      completedBookings.map(async (booking) => {
        try {
          const res = await axios.get(`/api/reviews/booking/${booking.id}`);
          if (res.data.data.hasReview) {
            reviewMap[booking.id] = res.data.data.review;
          }
        } catch (_) {}
      })
    );
    setReviewedBookings(reviewMap);
  };

  const handleCancelBooking = async (booking) => {
    const hoursUntil = (new Date(booking.startDate) - new Date()) / (1000 * 60 * 60);
    const total = parseFloat(booking.totalAmount);
    const hasPaid = booking.paymentStatus === 'SUCCEEDED';
    let refundPreview = '';
    if (!hasPaid) refundPreview = 'No payment was made — booking will simply be removed.';
    else if (hoursUntil > 72) refundPreview = `Full refund of $${total.toFixed(2)} will be processed.`;
    else if (hoursUntil > 48) refundPreview = `50% refund ($${(total * 0.5).toFixed(2)}) will be processed. $${(total * 0.5).toFixed(2)} cancellation fee applies (48–72h policy).`;
    else refundPreview = `No refund — cancellation is less than 48 hours before the tour.`;

    const reason = prompt('Reason for cancellation:\n\n' + refundPreview);
    if (!reason) return;
    if (!confirm('Cancel "' + booking.tour.title + '"?\n\n' + refundPreview)) return;

    try {
      const response = await axios.post(`/api/bookings/${booking.id}/cancel`, { reason });
      toast.success(response.data.message);
      fetchBookings();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const getRefundLabel = (booking) => {
    if (booking.status !== 'CONFIRMED' || booking.paymentStatus !== 'SUCCEEDED') return null;
    const hoursUntil = (new Date(booking.startDate) - new Date()) / (1000 * 60 * 60);
    if (hoursUntil > 72) return { text: 'Free cancellation', color: 'text-green-600' };
    if (hoursUntil > 48) return { text: '50% refund if cancelled', color: 'text-yellow-600' };
    if (hoursUntil > 0)  return { text: 'No refund if cancelled', color: 'text-red-500' };
    return null;
  };

  const getStatusBadge = (booking) => {
    const statusConfig = {
      PENDING:   { bg: 'bg-yellow-100',  text: 'text-yellow-700',  icon: Clock,         label: 'Pending' },
      CONFIRMED: { bg: 'bg-green-100',   text: 'text-green-700',   icon: CheckCircle,   label: 'Confirmed' },
      COMPLETED: { bg: 'bg-blue-100',    text: 'text-blue-700',    icon: CheckCircle,   label: 'Completed' },
      CANCELLED: { bg: 'bg-red-100',     text: 'text-red-700',     icon: XCircle,       label: 'Cancelled' }
    };

    const config = statusConfig[booking.status] || statusConfig.PENDING;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center ${config.bg} ${config.text} px-3 py-1 rounded-full text-xs font-semibold`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const canCancel = (booking) => {
    if (!['CONFIRMED', 'PENDING'].includes(booking.status)) return false;
    const hoursUntil = (new Date(booking.startDate) - new Date()) / (1000 * 60 * 60);
    return hoursUntil > 0;
  };

  const FILTER_TABS = [
    { value: 'all',       label: 'All' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  const filteredBookings = bookings.filter((b) =>
    filter === 'all' ? true : b.status.toLowerCase() === filter
  );
  const totalPages = Math.ceil(filteredBookings.length / PAGE_SIZE);
  const pagedBookings = filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Layout>
      {reviewModal && (
        <ReviewModal
          booking={reviewModal}
          onClose={() => setReviewModal(null)}
          onSuccess={() => { fetchBookings(); }}
        />
      )}

      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
            <button
              onClick={() => navigate('/tourist/refunds')}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> My Refunds
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2 flex-wrap">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => { setFilter(tab.value); setPage(1); }}
                className={`flex-1 min-w-[80px] px-4 py-2.5 rounded-lg font-semibold transition-colors ${
                  filter === tab.value
                    ? 'bg-orange-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <Calendar className="w-20 h-20 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">No bookings found</h3>
              <p className="text-gray-600 mb-8">Start exploring tours to make your first booking!</p>
              <button
                onClick={() => navigate('/tours')}
                className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
              >
                Browse Tours
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-6">
                {pagedBookings.map((booking) => {
                  const existingReview = reviewedBookings[booking.id];
                  const isCompleted = booking.status === 'COMPLETED';

                  return (
                    <div
                      key={booking.id}
                      className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
                    >
                      <div className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-1">{booking.tour.title}</h3>
                            <p className="text-sm text-gray-500">Ref: {booking.bookingReference}</p>
                          </div>
                          {getStatusBadge(booking)}
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div className="flex items-center text-gray-700">
                            <MapPin className="w-5 h-5 mr-2 text-orange-600" />
                            {booking.tour.destination}
                          </div>
                          <div className="flex items-center text-gray-700">
                            <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                            {new Date(booking.startDate).toLocaleDateString('en-US', {
                              month: 'long', day: 'numeric', year: 'numeric'
                            })}
                            {' – '}
                            {new Date(booking.endDate).toLocaleDateString('en-US', {
                              month: 'long', day: 'numeric', year: 'numeric'
                            })}
                          </div>
                          <div className="flex items-center text-gray-700">
                            <Users className="w-5 h-5 mr-2 text-purple-600" />
                            {booking.numberOfPeople} person(s)
                          </div>
                          <div className="flex items-center text-gray-700">
                            <Clock className="w-5 h-5 mr-2 text-green-600" />
                            {booking.tour.duration} days
                          </div>
                        </div>

                        {/* Guide info */}
                        <div className="bg-gray-50 rounded-lg p-4 mb-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">Your Guide:</p>
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-gray-900">{booking.tour.guide.name}</p>
                              <p className="text-sm text-gray-600">{booking.tour.guide.email}</p>
                            </div>
                            <button
                              onClick={() => navigate(`/messages/${booking.tour.guide.id}`)}
                              className="flex items-center bg-orange-100 hover:bg-orange-200 text-orange-700 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                            >
                              <MessageCircle className="w-4 h-4 mr-2" />
                              Message
                            </button>
                          </div>
                        </div>

                        {/* Review section for completed bookings */}
                        {isCompleted && (
                          <div className="mb-4">
                            {existingReview ? (
                              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2">
                                  <p className="text-sm font-bold text-amber-800">Your Review</p>
                                  <StarDisplay rating={existingReview.rating} />
                                </div>
                                {existingReview.comment && (
                                  <p className="text-sm text-amber-900 italic">"{existingReview.comment}"</p>
                                )}
                                <p className="text-xs text-amber-600 mt-2">
                                  Submitted on {new Date(existingReview.createdAt).toLocaleDateString('en-US', {
                                    month: 'short', day: 'numeric', year: 'numeric'
                                  })}
                                </p>
                              </div>
                            ) : (
                              <div className="bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-200 border-dashed rounded-xl p-4 flex items-center justify-between">
                                <div>
                                  <p className="text-sm font-bold text-orange-900">Tour Completed!</p>
                                  <p className="text-xs text-orange-700 mt-1">Share your experience with other travelers</p>
                                </div>
                                <button
                                  onClick={() => setReviewModal(booking)}
                                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors shadow-md hover:shadow-orange-200"
                                >
                                  <Star className="w-4 h-4" />
                                  Write Review
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Pricing + actions */}
                        <div className="border-t border-gray-200 pt-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm text-gray-600">Total Amount</p>
                              <p className="text-2xl font-bold text-gray-900">
                                <DualPrice usd={booking.totalAmount} />
                              </p>
                              {booking.refundAmount > 0 && (
                                <p className="text-sm text-green-600">
                                  Refunded: {formatUSD(booking.refundAmount)}
                                </p>
                              )}
                              {(() => {
                                const label = getRefundLabel(booking);
                                return label ? (
                                  <p className={`text-xs font-medium mt-1 ${label.color}`}>{label.text}</p>
                                ) : null;
                              })()}
                            </div>
                            <div className="flex gap-3">
                              <button
                                onClick={() => navigate(`/tours/${booking.tour.id}`)}
                                className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-6 py-2 rounded-lg font-semibold transition-colors"
                              >
                                View Tour
                              </button>
                              {canCancel(booking) && (
                                <button
                                  onClick={() => handleCancelBooking(booking)}
                                  className="bg-red-100 hover:bg-red-200 text-red-700 px-6 py-2 rounded-lg font-semibold transition-colors"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-4 py-2 rounded-lg border font-semibold text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors">
                    ← Prev
                  </button>
                  <span className="text-sm text-gray-600 font-medium">
                    Page {page} of {totalPages} · {filteredBookings.length} bookings
                  </span>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="px-4 py-2 rounded-lg border font-semibold text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors">
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default TouristBookings;