import { useState } from 'react';
import { Star, X, Send, MessageSquare } from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';

const StarRating = ({ value, onChange, size = 'lg' }) => {
  const [hovered, setHovered] = useState(0);
  const starSize = size === 'lg' ? 'w-10 h-10' : 'w-6 h-6';

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange && onChange(star)}
          onMouseEnter={() => onChange && setHovered(star)}
          onMouseLeave={() => onChange && setHovered(0)}
          className={`${starSize} transition-all duration-150 ${onChange ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
        >
          <Star
            className={`w-full h-full transition-colors ${
              star <= (hovered || value)
                ? 'text-amber-400 fill-amber-400'
                : 'text-gray-300 fill-gray-100'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

const ratingLabels = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

const ReviewModal = ({ booking, onClose, onSuccess }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error('Please select a star rating');
      return;
    }

    setLoading(true);
    try {
      await axios.post('/api/reviews', {
        bookingId: booking.id,
        rating,
        comment: comment.trim() || undefined
      });
      toast.success('Review submitted! Thank you for your feedback.');
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-8 py-6 text-white">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white rounded-full p-2 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold mb-1">Rate Your Experience</h2>
          <p className="text-orange-100 text-sm">{booking.tour?.title}</p>
          <p className="text-orange-200 text-xs mt-1">
            Guided by {booking.tour?.guide?.name}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          {/* Star Rating */}
          <div className="text-center mb-8">
            <p className="text-gray-700 font-semibold mb-4 text-lg">
              How would you rate this tour?
            </p>
            <div className="flex justify-center mb-3">
              <StarRating value={rating} onChange={setRating} size="lg" />
            </div>
            {rating > 0 && (
              <div className="inline-block bg-amber-50 border border-amber-200 text-amber-700 px-4 py-1 rounded-full text-sm font-semibold transition-all">
                {ratingLabels[rating]}
              </div>
            )}
          </div>

          {/* Comment */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-orange-500" />
              Share your experience (optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you enjoy most? Any tips for future travelers?"
              rows={4}
              maxLength={1000}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 resize-none text-sm text-gray-700 placeholder-gray-400 transition-colors"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{comment.length}/1000</p>
          </div>

          {/* Tour Summary */}
          <div className="bg-orange-50 rounded-xl p-4 mb-6">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Destination</span>
              <span className="font-semibold text-gray-900">{booking.tour?.destination}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600 mt-1">
              <span>Tour Date</span>
              <span className="font-semibold text-gray-900">
                {new Date(booking.startDate).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric'
                })}
              </span>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl font-semibold border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || rating === 0}
              className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white transition-all shadow-lg hover:shadow-orange-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Review
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export { StarRating };
export default ReviewModal;