// components/TourCard.jsx - Reusable Tour Card Component
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, Users, Star, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DualPrice } from '../../utils/currency.jsx';

/* ── Category display map ──────────────────────────────────────────── */
const CATEGORY_MAP = {
  HIKING:       { label: 'Hiking',      emoji: '🥾', color: 'bg-green-100 text-green-700' },
  TREKKING:     { label: 'Trekking',    emoji: '⛺', color: 'bg-emerald-100 text-emerald-700' },
  HISTORICAL:   { label: 'Historical',  emoji: '🏛️', color: 'bg-amber-100 text-amber-700' },
  CITY_TOUR:    { label: 'City Tour',   emoji: '🏙️', color: 'bg-blue-100 text-blue-700' },
  CULTURAL:     { label: 'Cultural',    emoji: '🎭', color: 'bg-purple-100 text-purple-700' },
  WILDLIFE:     { label: 'Wildlife',    emoji: '🦁', color: 'bg-yellow-100 text-yellow-700' },
  ADVENTURE:    { label: 'Adventure',   emoji: '🧗', color: 'bg-red-100 text-red-700' },
  WATER_SPORTS: { label: 'Water Sports',emoji: '🚣', color: 'bg-cyan-100 text-cyan-700' },
  SPIRITUAL:    { label: 'Spiritual',   emoji: '🕌', color: 'bg-indigo-100 text-indigo-700' },
  FOOD_TOUR:    { label: 'Food Tour',   emoji: '🍜', color: 'bg-orange-100 text-orange-700' },
  PHOTOGRAPHY:  { label: 'Photography', emoji: '📷', color: 'bg-pink-100 text-pink-700' },
  OTHER:        { label: 'Other',       emoji: '✨', color: 'bg-gray-100 text-gray-600' },
};

const TourCard = ({ tour }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleCardClick = () => {
    if (!user) {
      navigate('/login', { state: { from: `/tours/${tour.id}` } });
      return;
    }
    navigate(`/tours/${tour.id}`);
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy':        return 'bg-green-100 text-green-700 border-green-200';
      case 'moderate':    return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'challenging':
      case 'difficult':   return 'bg-red-100 text-red-700 border-red-200';
      default:            return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const categoryInfo = CATEGORY_MAP[tour.category] || CATEGORY_MAP.OTHER;

  return (
    <div
      onClick={handleCardClick}
      className="bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 transform hover:-translate-y-2 cursor-pointer group"
    >
      {/* Image Container */}
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-orange-100 to-amber-100">
        {tour.images?.length > 0 ? (
          <img
            src={tour.images[0]}
            alt={tour.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <MapPin className="w-20 h-20 text-orange-300" />
          </div>
        )}

        {/* Verified Badge */}
        {tour.isVerified && (
          <div className="absolute top-3 left-3 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center shadow-lg">
            <Shield className="w-3 h-3 mr-1" /> Verified
          </div>
        )}

        {/* Price Badge */}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
          <DualPrice usd={tour.price} />
        </div>

        {/* Difficulty Badge */}
        <div className={`absolute bottom-3 right-3 px-3 py-1 rounded-full text-xs font-semibold border-2 backdrop-blur-sm ${getDifficultyColor(tour.difficulty)}`}>
          {tour.difficulty}
        </div>

        {/* Category Badge */}
        {tour.category && tour.category !== 'OTHER' && (
          <div className={`absolute bottom-3 left-3 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${categoryInfo.color}`}>
            {categoryInfo.emoji} {categoryInfo.label}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5">
        {/* Guide Info */}
        {tour.guide && (
          <div className="flex items-center mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-2 overflow-hidden flex-shrink-0">
              {tour.guide.profileImage
                ? <img src={tour.guide.profileImage} alt={tour.guide.name} className="w-full h-full object-cover" />
                : <Users className="w-4 h-4 text-orange-600" />
              }
            </div>
            <span className="text-sm text-gray-600 font-medium">{tour.guide.name}</span>
          </div>
        )}

        {/* Title */}
        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
          {tour.title}
        </h3>

        {/* Location */}
        <div className="flex items-center text-gray-600 mb-3">
          <MapPin className="w-4 h-4 mr-1 text-orange-600 flex-shrink-0" />
          <span className="text-sm truncate">{tour.destination}</span>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 line-clamp-2 mb-4 min-h-[2.5rem]">
          {tour.description}
        </p>

        {/* Tour Details */}
        <div className="grid grid-cols-3 gap-2 mb-4 pb-4 border-b border-gray-100">
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <Clock className="w-4 h-4 text-orange-600" />
            </div>
            <div className="text-xs text-gray-500">Duration</div>
            <div className="text-sm font-semibold text-gray-900">{tour.duration} days</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <Users className="w-4 h-4 text-orange-600" />
            </div>
            <div className="text-xs text-gray-500">Group</div>
            <div className="text-sm font-semibold text-gray-900">Max {tour.maxGroupSize}</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <Star className="w-4 h-4 text-yellow-400 fill-current" />
            </div>
            <div className="text-xs text-gray-500">Rating</div>
            <div className="text-sm font-semibold text-gray-900">
              {tour.averageRating > 0 ? tour.averageRating.toFixed(1) : 'New'}
            </div>
          </div>
        </div>

        {/* Rating & Reviews */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {tour.averageRating > 0 ? (
              <>
                <Star className="w-5 h-5 text-yellow-400 fill-current mr-1" />
                <span className="font-semibold text-gray-900">{tour.averageRating.toFixed(1)}</span>
                <span className="text-sm text-gray-500 ml-1">
                  ({tour.reviewCount || 0} {tour.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </>
            ) : (
              <span className="text-sm text-gray-500 flex items-center">
                <Star className="w-4 h-4 text-gray-400 mr-1" /> No reviews yet
              </span>
            )}
          </div>
        </div>

        <button
          onClick={handleCardClick}
          className="w-full mt-4 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white py-3 rounded-xl font-semibold transition-all transform group-hover:scale-105 shadow-md hover:shadow-lg"
        >
          View Details →
        </button>
      </div>
    </div>
  );
};

export default TourCard;