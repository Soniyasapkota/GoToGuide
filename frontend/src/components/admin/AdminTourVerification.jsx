import { useState, useEffect } from 'react';
import { 
  MapPin, Clock, Users, DollarSign, CheckCircle, XCircle, 
  Eye, AlertCircle, Calendar, Navigation
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const AdminTourVerification = () => {
  const [tours, setTours] = useState([]);
  const [selectedTour, setSelectedTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // pending, all, approved, rejected
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchTours();
  }, [filter]);

  const fetchTours = async () => {
    setLoading(true);
    try {
      const endpoint = filter === 'pending' 
        ? '/api/admin/tours/pending'
        : `/api/admin/tours${filter !== 'all' ? `?status=${filter.toUpperCase()}` : ''}`;
      
      const response = await axios.get(endpoint);
      setTours(response.data.data.tours);
    } catch (error) {
      console.error('Failed to fetch tours:', error);
      toast.error('Failed to load tours');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (tourId) => {
    if (!confirm('Are you sure you want to approve this tour?')) return;

    try {
      await axios.put(`/api/admin/tours/${tourId}/approve`);
      toast.success('Tour approved successfully! Guide has been notified.');
      fetchTours();
      setShowDetailModal(false);
    } catch (error) {
      console.error('Failed to approve tour:', error);
      toast.error(error.response?.data?.message || 'Failed to approve tour');
    }
  };

  const handleReject = async (tourId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      await axios.put(`/api/admin/tours/${tourId}/reject`, { reason });
      toast.success('Tour rejected. Guide has been notified with the reason.');
      fetchTours();
      setShowDetailModal(false);
    } catch (error) {
      console.error('Failed to reject tour:', error);
      toast.error(error.response?.data?.message || 'Failed to reject tour');
    }
  };

  const viewTourDetails = async (tourId) => {
    try {
      const response = await axios.get(`/api/admin/tours/${tourId}`);
      setSelectedTour(response.data.data.tour);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Failed to fetch tour details:', error);
      toast.error('Failed to load tour details');
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'APPROVED':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold border-2 border-green-200 flex items-center">
            <CheckCircle className="w-3 h-3 mr-1" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold border-2 border-red-200 flex items-center">
            <XCircle className="w-3 h-3 mr-1" /> Rejected
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold border-2 border-yellow-200 flex items-center">
            <Clock className="w-3 h-3 mr-1" /> Pending
          </span>
        );
    }
  };

  const stats = {
    total: tours.length,
    pending: tours.filter(t => t.verificationStatus === 'PENDING').length,
    approved: tours.filter(t => t.verificationStatus === 'APPROVED').length,
    rejected: tours.filter(t => t.verificationStatus === 'REJECTED').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center">
            <MapPin className="w-8 h-8 mr-3 text-orange-600" />
            Tour Verification
          </h2>
          <p className="text-gray-600 mt-1">Review and approve tours submitted by guides</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="text-3xl font-bold text-gray-900 mb-1">{stats.total}</div>
          <div className="text-sm text-gray-600">Total Tours</div>
        </div>
        <div className="bg-yellow-50 rounded-xl shadow-sm p-6 border-2 border-yellow-200">
          <div className="text-3xl font-bold text-yellow-700 mb-1">{stats.pending}</div>
          <div className="text-sm text-yellow-700 font-medium">Pending Review</div>
        </div>
        <div className="bg-green-50 rounded-xl shadow-sm p-6 border-2 border-green-200">
          <div className="text-3xl font-bold text-green-700 mb-1">{stats.approved}</div>
          <div className="text-sm text-green-700 font-medium">Approved</div>
        </div>
        <div className="bg-red-50 rounded-xl shadow-sm p-6 border-2 border-red-200">
          <div className="text-3xl font-bold text-red-700 mb-1">{stats.rejected}</div>
          <div className="text-sm text-red-700 font-medium">Rejected</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-xl shadow-sm p-2 inline-flex border border-gray-200">
        {[
          { key: 'pending', label: 'Pending', badge: stats.pending },
          { key: 'all', label: 'All Tours' },
          { key: 'approved', label: 'Approved' },
          { key: 'rejected', label: 'Rejected' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-6 py-2 rounded-lg font-semibold transition-all ${
              filter === tab.key
                ? 'bg-orange-600 text-white shadow-md'
                : 'text-gray-600 hover:text-orange-600 hover:bg-orange-50'
            }`}
          >
            {tab.label}
            {tab.badge > 0 && (
              <span className="ml-2 bg-white text-orange-600 px-2 py-0.5 rounded-full text-xs font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tours List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : tours.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-16 text-center border border-gray-200">
          <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">No {filter} tours found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tours.map((tour) => (
            <div key={tour.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <h3 className="text-xl font-bold text-gray-900">{tour.title}</h3>
                      {getStatusBadge(tour.verificationStatus)}
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Guide</p>
                        <p className="font-semibold text-gray-900">{tour.guide.name}</p>
                        <p className="text-sm text-gray-500">{tour.guide.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Destination</p>
                        <p className="font-semibold text-gray-900 flex items-center">
                          <MapPin className="w-4 h-4 mr-1 text-orange-600" />
                          {tour.destination}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Duration & Group</p>
                        <div className="flex items-center space-x-4">
                          <span className="font-semibold text-gray-900 flex items-center">
                            <Clock className="w-4 h-4 mr-1 text-orange-600" />
                            {tour.duration} days
                          </span>
                          <span className="font-semibold text-gray-900 flex items-center">
                            <Users className="w-4 h-4 mr-1 text-orange-600" />
                            Max {tour.maxGroupSize}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Price & Difficulty</p>
                        <div className="flex items-center space-x-4">
                          <span className="font-semibold text-orange-600 flex items-center">
                            <DollarSign className="w-4 h-4 mr-1" />
                            ${parseFloat(tour.price).toFixed(0)}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            tour.difficulty === 'Easy' ? 'bg-green-100 text-green-700' :
                            tour.difficulty === 'Moderate' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {tour.difficulty}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 mb-4">
                      <p className="text-sm text-gray-700 line-clamp-2">{tour.description}</p>
                    </div>

                    <div className="flex items-center text-sm text-gray-500 space-x-4">
                      <span><Calendar className="w-4 h-4 inline mr-1" />
                        Submitted: {new Date(tour.createdAt).toLocaleDateString()}
                      </span>
                      <span>{tour._count?.bookings || 0} bookings</span>
                      <span>{tour._count?.reviews || 0} reviews</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => viewTourDetails(tour.id)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold transition-all flex items-center justify-center"
                  >
                    <Eye className="w-5 h-5 mr-2" />
                    View Details
                  </button>
                  {tour.verificationStatus === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleApprove(tour.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-all flex items-center justify-center"
                      >
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(tour.id)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-all flex items-center justify-center"
                      >
                        <XCircle className="w-5 h-5 mr-2" />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedTour && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-900">{selectedTour.title}</h2>
                {getStatusBadge(selectedTour.verificationStatus)}
              </div>

              {/* Images */}
              {selectedTour.images && selectedTour.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mb-6">
                  {selectedTour.images.map((img, idx) => (
                    <img key={idx} src={img} alt={`Tour ${idx + 1}`} className="w-full h-32 object-cover rounded-lg" />
                  ))}
                </div>
              )}

              {/* Description */}
              <div className="mb-6">
                <h3 className="text-lg font-bold mb-2">Description</h3>
                <p className="text-gray-700 whitespace-pre-line">{selectedTour.description}</p>
              </div>

              {/* Map */}
              {selectedTour.mapData && selectedTour.mapData.center && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold mb-2 flex items-center">
                    <Navigation className="w-5 h-5 mr-2 text-orange-600" />
                    Tour Route
                  </h3>
                  <div className="h-64 rounded-lg overflow-hidden">
                    <MapContainer
                      center={[selectedTour.mapData.center.lat, selectedTour.mapData.center.lng]}
                      zoom={selectedTour.mapData.zoom || 13}
                      style={{ height: '100%', width: '100%' }}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      {selectedTour.mapData.markers && selectedTour.mapData.markers.length > 1 && (
                        <Polyline positions={selectedTour.mapData.markers.map(m => [m.lat, m.lng])} color="#f97316" />
                      )}
                      {selectedTour.mapData.markers && selectedTour.mapData.markers.map((m, idx) => (
                        <Marker key={idx} position={[m.lat, m.lng]}>
                          <Popup>{m.label}</Popup>
                        </Marker>
                      ))}
                    </MapContainer>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold"
                >
                  Close
                </button>
                {selectedTour.verificationStatus === 'PENDING' && (
                  <>
                    <button
                      onClick={() => handleApprove(selectedTour.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold"
                    >
                      <CheckCircle className="w-5 h-5 inline mr-2" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(selectedTour.id)}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold"
                    >
                      <XCircle className="w-5 h-5 inline mr-2" />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTourVerification;