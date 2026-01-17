import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  MapPin, 
  LogOut, 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Shield, 
  CheckCircle,
  Star,
  MessageCircle,
  Navigation,
  ArrowLeft,
  Award,
  Globe,
  Clock
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

const PublicGuideProfile = () => {
  const { guideId } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [guide, setGuide] = useState(null);
  const [guideTours, setGuideTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLocationShare, setShowLocationShare] = useState(false);
  const [sharingLocation, setSharingLocation] = useState(false);

  useEffect(() => {
    fetchGuideProfile();
    fetchGuideTours();
  }, [guideId]);

  const fetchGuideProfile = async () => {
    try {
      const response = await axios.get(`/api/users/guide/${guideId}`);
      setGuide(response.data.data.guide);
    } catch (error) {
      console.error('Failed to fetch guide:', error);
      toast.error('Failed to load guide profile');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const fetchGuideTours = async () => {
    try {
      const response = await axios.get(`/api/tours?guideId=${guideId}&verified=true`);
      setGuideTours(response.data.data.tours || []);
    } catch (error) {
      console.error('Failed to fetch guide tours:', error);
    }
  };

  const handleChatWithGuide = () => {
    // Navigate to chat/messages page with guide ID
    navigate(`/messages/${guideId}`, { state: { guideName: guide?.name } });
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setSharingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          // Send location to guide via message or API
          await axios.post('/api/messages/share-location', {
            recipientId: guideId,
            location: {
              lat: latitude,
              lng: longitude,
              timestamp: new Date().toISOString()
            }
          });
          
          toast.success('Location shared with guide!');
          setShowLocationShare(false);
        } catch (error) {
          console.error('Failed to share location:', error);
          toast.error('Failed to share location');
        } finally {
          setSharingLocation(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast.error('Unable to get your location');
        setSharingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );
  };

  const handleViewOnMap = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapsUrl = `https://www.google.com/maps/dir/${latitude},${longitude}/@${latitude},${longitude},15z`;
        window.open(mapsUrl, '_blank');
      },
      (error) => {
        toast.error('Unable to get your location');
      }
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!guide) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/tours" className="text-gray-600 hover:text-orange-600">Browse Tours</Link>
            {user?.role === 'TOURIST' && (
              <>
                <Link to="/tourist/dashboard" className="text-gray-600 hover:text-orange-600">Dashboard</Link>
                <Link to="/tourist/profile" className="text-gray-600 hover:text-orange-600">Profile</Link>
              </>
            )}
          </nav>

          <button
            onClick={logout}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Back Button */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-orange-600 hover:text-orange-700 font-semibold transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-1" />
          Back to Tour
        </button>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-8 py-12 text-white">
            <div className="flex items-center space-x-6">
              <div className="w-32 h-32 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                {guide.profileImage ? (
                  <img
                    src={guide.profileImage}
                    alt={guide.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-16 h-16" />
                )}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">{guide.name}</h1>
                <p className="text-orange-100 mb-4">Professional Tour Guide</p>
                <div className="flex items-center space-x-2">
                  <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                    <Shield className="w-4 h-4 mr-1" />
                    <span className="text-sm font-semibold">GUIDE</span>
                  </div>
                  {guide.isGuideVerified && (
                    <div className="bg-green-500/80 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      <span className="text-sm font-semibold">Verified</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {user?.role === 'TOURIST' && (
            <div className="bg-orange-50 px-8 py-6 border-b border-orange-100">
              <div className="grid md:grid-cols-2 gap-4">
                <button
                  onClick={handleChatWithGuide}
                  className="flex items-center justify-center space-x-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Chat with Guide</span>
                </button>
                <button
                  onClick={() => setShowLocationShare(!showLocationShare)}
                  className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                >
                  <Navigation className="w-5 h-5" />
                  <span>Share Location</span>
                </button>
              </div>

              {/* Location Share Options */}
              {showLocationShare && (
                <div className="mt-4 p-4 bg-white rounded-lg border border-blue-200">
                  <p className="text-sm text-gray-700 mb-4">
                    Share your current location with {guide.name} to help them find you or plan your tour route.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleShareLocation}
                      disabled={sharingLocation}
                      className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                    >
                      {sharingLocation ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sharing...</span>
                        </>
                      ) : (
                        <>
                          <Navigation className="w-4 h-4" />
                          <span>Send Location</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleViewOnMap}
                      className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                      <span>View on Map</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Profile Information */}
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Guide Information</h2>

            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Full Name</p>
                    <p className="font-semibold text-gray-900">{guide.name}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                  <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-semibold text-gray-900">{guide.email}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                  <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-semibold text-gray-900">{guide.phone || 'Not provided'}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Member Since</p>
                    <p className="font-semibold text-gray-900">
                      {new Date(guide.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-4 bg-orange-50 rounded-lg md:col-span-2">
                  <Shield className="w-5 h-5 text-orange-600 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-600">Verification Status</p>
                    <p className="font-semibold text-orange-600">
                      {guide.isGuideVerified ? 'Verified Professional Guide' : 'Pending Verification'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Guide Stats */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-6 mt-8">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Award className="w-5 h-5 mr-2 text-orange-600" />
                  Guide Statistics
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">{guideTours.length}</div>
                    <div className="text-sm text-gray-600">Active Tours</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {guide.averageRating || '5.0'}
                    </div>
                    <div className="text-sm text-gray-600 flex items-center justify-center">
                      <Star className="w-4 h-4 text-yellow-500 mr-1" />
                      Rating
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {guide.totalReviews || '0'}
                    </div>
                    <div className="text-sm text-gray-600">Reviews</div>
                  </div>
                </div>
              </div>

              {/* Tours by this Guide */}
              {guideTours.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <MapPin className="w-5 h-5 mr-2 text-orange-600" />
                    Tours by {guide.name}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {guideTours.slice(0, 4).map((tour) => (
                      <div
                        key={tour.id}
                        onClick={() => navigate(`/tours/${tour.id}`)}
                        className="border border-gray-200 rounded-xl p-4 hover:border-orange-300 hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="flex items-start space-x-3">
                          {tour.images?.[0] ? (
                            <img
                              src={tour.images[0]}
                              alt={tour.title}
                              className="w-20 h-20 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-amber-500 rounded-lg flex items-center justify-center">
                              <MapPin className="w-8 h-8 text-white" />
                            </div>
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 mb-1">{tour.title}</h4>
                            <p className="text-sm text-gray-600 mb-2 flex items-center">
                              <MapPin className="w-3 h-3 mr-1" />
                              {tour.destination}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600 flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {tour.duration} days
                              </span>
                              <span className="text-orange-600 font-bold">${tour.price}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {guideTours.length > 4 && (
                    <button
                      onClick={() => navigate(`/tours?guideId=${guideId}`)}
                      className="mt-4 w-full text-center text-orange-600 hover:text-orange-700 font-semibold"
                    >
                      View All {guideTours.length} Tours →
                    </button>
                  )}
                </div>
              )}

              {/* Contact Information */}
              <div className="bg-blue-50 rounded-xl p-6 border border-blue-200 mt-8">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Need Help?</h3>
                <p className="text-sm text-gray-700 mb-4">
                  Have questions about tours or need assistance? Feel free to reach out to {guide.name} directly.
                </p>
                {user?.role === 'TOURIST' && (
                  <button
                    onClick={handleChatWithGuide}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Send Message</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicGuideProfile;