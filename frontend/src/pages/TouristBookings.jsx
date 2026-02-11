import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Calendar, MapPin, Users, DollarSign, Clock, AlertCircle, CheckCircle, XCircle, MessageCircle } from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import toast from 'react-hot-toast';

const TouristBookings = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchBookings();
    if (location.state?.message) {
      toast.success(location.state.message);
    }
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/my-bookings');
      setBookings(response.data.data.bookings);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId, tourTitle) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (!reason) return;

    if (!confirm(`Are you sure you want to cancel booking for "${tourTitle}"?`)) return;

    try {
      const response = await axios.post(`/api/bookings/${bookingId}/cancel`, { reason });
      toast.success(response.data.message);
      fetchBookings();
    } catch (error) {
      console.error('Cancel booking error:', error);
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const getStatusBadge = (booking) => {
    const statusConfig = {
      PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock },
      CONFIRMED: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
      COMPLETED: { bg: 'bg-blue-100', text: 'text-blue-700', icon: CheckCircle },
      CANCELLED: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle }
    };

    const config = statusConfig[booking.status] || statusConfig.PENDING;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center ${config.bg} ${config.text} px-3 py-1 rounded-full text-xs font-semibold`}>
        <Icon className="w-3 h-3 mr-1" />
        {booking.status}
      </span>
    );
  };

  const canCancel = (booking) => {
    if (booking.status !== 'CONFIRMED' && booking.status !== 'PENDING') return false;
    
    const startDate = new Date(booking.startDate);
    const now = new Date();
    const hoursUntilTour = (startDate - now) / (1000 * 60 * 60);
    
    return hoursUntilTour >= 24;
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status.toLowerCase() === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (

    <Layout>
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Bookings</h1>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2">
          {[
            { value: 'all', label: 'All' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'pending', label: 'Pending' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' }
          ].map(tab => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-colors ${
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
          <div className="space-y-6">
            {filteredBookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-1">
                        {booking.tour.title}
                      </h3>
                      <p className="text-sm text-gray-500">
                        Booking Reference: {booking.bookingReference}
                      </p>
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

                  {/* Guide Info */}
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

                  {/* Pricing */}
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm text-gray-600">Total Amount</p>
                        <p className="text-2xl font-bold text-gray-900">
                          ${parseFloat(booking.totalAmount).toFixed(2)}
                        </p>
                        {booking.refundAmount && (
                          <p className="text-sm text-green-600">
                            Refunded: ${parseFloat(booking.refundAmount).toFixed(2)}
                          </p>
                        )}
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
                            onClick={() => handleCancelBooking(booking.id, booking.tour.title)}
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
            ))}
          </div>
        )}
      </div>
    </div>
    </Layout>
  );
};

export default TouristBookings;