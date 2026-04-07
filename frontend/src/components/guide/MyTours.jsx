import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../layout/Layout';
import { MapPin, Plus, Edit, Trash2, Eye, Star, Clock, Users, DollarSign, Calendar, CheckCircle, XCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { DualPrice } from '../../utils/currency';

const MyTours = () => {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();   // ← ADD THIS

  useEffect(() => {
    fetchMyTours();
  }, []);

  const fetchMyTours = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/tours/my-tours', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      const data = await response.json();
      setTours(data.data.tours);
    } catch (error) {
      console.error('Failed to fetch tours:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (tourId, tourTitle) => {
    if (!confirm(`Are you sure you want to delete "${tourTitle}"?\n\nIf this tour has booking history or reviews, it will be deactivated (hidden from tourists) rather than fully removed, to preserve records.`)) return;

    try {
      const response = await fetch(`/api/tours/${tourId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        alert(data.message || 'Failed to delete tour');
        return;
      }
      alert(data.message || 'Tour deleted successfully');
      fetchMyTours();
    } catch (error) {
      alert('Failed to delete tour');
    }
  };

  const getStatusBadge = (tour) => {
    switch (tour.verificationStatus) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-semibold">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold">
            <AlertCircle className="w-3 h-3 mr-1" />
            Pending Review
          </span>
        );
    }
  };

  const filteredTours = tours.filter(tour => {
    if (filter === 'all') return true;
    if (filter === 'deactivated') return !tour.isActive;
    if (filter === 'approved') return tour.verificationStatus.toLowerCase() === 'approved' && tour.isActive;
    return tour.verificationStatus.toLowerCase() === filter;
  });

  return (
    <Layout>
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* ✅ FIX: use navigate() instead of window.location.href */}
              <button
                onClick={() => navigate('/guide/dashboard')}
                className="flex items-center text-gray-600 hover:text-orange-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back
              </button>
              <div className="flex items-center space-x-2">
                <MapPin className="w-6 h-6 text-orange-600" />
                <span className="text-xl font-bold text-gray-900">My Tours</span>
              </div>
            </div>

            {/* ✅ FIX: use navigate() */}
            <button
              onClick={() => navigate('/guide/create-tour')}
              className="flex items-center bg-orange-600 hover:bg-orange-700 text-white px-6 py-2.5 rounded-lg font-semibold transition-colors shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create New Tour
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2 flex-wrap">
          {[
            { value: 'all', label: 'All Tours', count: tours.length },
            { value: 'approved', label: 'Approved', count: tours.filter(t => t.verificationStatus === 'APPROVED' && t.isActive).length },
            { value: 'pending', label: 'Pending', count: tours.filter(t => t.verificationStatus === 'PENDING').length },
            { value: 'rejected', label: 'Rejected', count: tours.filter(t => t.verificationStatus === 'REJECTED').length },
            { value: 'deactivated', label: 'Deactivated', count: tours.filter(t => !t.isActive).length },
          ].map(tab => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-colors ${
                filter === tab.value
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                filter === tab.value ? 'bg-white/20' : 'bg-gray-200'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your tours...</p>
          </div>
        ) : filteredTours.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <MapPin className="w-20 h-20 text-gray-300 mx-auto mb-6" />
            <h3 className="text-2xl font-bold text-gray-900 mb-3">
              {filter === 'all' ? 'No tours yet' : `No ${filter} tours`}
            </h3>
            <p className="text-gray-600 mb-8">
              {filter === 'all'
                ? 'Start creating amazing tour experiences for travelers!'
                : `You don't have any ${filter} tours at the moment.`
              }
            </p>
            {filter === 'all' && (

              <button
                onClick={() => navigate('/guide/create-tour')}
                className="inline-flex items-center bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Your First Tour
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTours.map((tour) => (
              <div key={tour.id} className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden">
                <div className="relative h-48 bg-gradient-to-br from-orange-400 to-amber-500 overflow-hidden">
                  {tour.images && tour.images.length > 0 ? (
                    <img
                      src={tour.images[0]}
                      alt={tour.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <MapPin className="w-16 h-16 text-white opacity-50" />
                    </div>
                  )}

                  <div className="absolute top-3 right-3">
                    {getStatusBadge(tour)}
                  </div>

                  {!tour.isActive && (
                    <div className="absolute top-3 left-3">
                      <span className="bg-gray-900/80 text-white px-3 py-1 rounded-full text-xs font-semibold">
                        Deactivated
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-bold text-gray-900 line-clamp-2 flex-1">
                      {tour.title}
                    </h3>
                  </div>

                  <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                    {tour.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="w-4 h-4 mr-1.5 text-orange-600" />
                      {tour.destination}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="w-4 h-4 mr-1.5 text-blue-600" />
                      {tour.duration} days
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <DollarSign className="w-4 h-4 mr-1.5 text-green-600" />
                      <DualPrice usd={tour.price} />
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="w-4 h-4 mr-1.5 text-purple-600" />
                      Max {tour.maxGroupSize}
                    </div>
                  </div>

                  {tour.averageRating > 0 && (
                    <div className="flex items-center mb-4 pb-4 border-b border-gray-100">
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="ml-1 font-semibold text-gray-900">{tour.averageRating}</span>
                      <span className="ml-1 text-sm text-gray-500">
                        ({tour._count?.reviews || 0} reviews)
                      </span>
                    </div>
                  )}

                  {tour.availability && tour.availability.length > 0 && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center text-sm text-blue-700">
                        <Calendar className="w-4 h-4 mr-1.5" />
                        <span className="font-semibold">
                          {tour.availability.length} availability slot{tour.availability.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    {/* ✅ FIX: Eye icon - use navigate() instead of window.location.href
                        Root cause of the logout bug: window.location.href causes a full page
                        reload, which destroys the React auth context (in-memory token).
                        Using navigate() keeps the SPA alive and preserves auth state. */}
                    <button
                      onClick={() => navigate(`/tours/${tour.id}`)}
                      className="flex items-center justify-center bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {/* ✅ FIX: Edit button - use navigate() */}
                    <button
                      onClick={() => navigate(`/guide/tours/edit/${tour.id}`)}
                      className="flex items-center justify-center bg-orange-50 hover:bg-orange-100 text-orange-700 px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm"
                      title="Edit Tour"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(tour.id, tour.title)}
                      className="flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm"
                      title="Delete Tour"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    </Layout>
  );
};

export default MyTours;