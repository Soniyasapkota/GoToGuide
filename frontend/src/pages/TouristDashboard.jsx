import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, LogOut, Search, Star, Calendar, User as UserIcon, MessageCircle, TrendingUp, Clock, Users, DollarSign, ArrowRight } from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import MessagesWidget from '../components/tourist/MessagesWidget';
import toast from 'react-hot-toast';
import MountainsBg from '../assets/Mountains.png'; // adjust import path as needed

const TourCard = ({ tour, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-xl transition-all cursor-pointer group"
    >
      {/* Image */}
      <div className="relative h-48 overflow-hidden">
        {tour.images?.length ? (
          <img
            src={tour.images[0]}
            alt={tour.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
            <MapPin className="w-12 h-12 text-white" />
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-4 left-4">
          <span className="bg-green-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
            ✓ Verified
          </span>
        </div>

        <div className="absolute top-4 right-4 bg-white/90 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">
          ${parseFloat(tour.price).toFixed(2)}
        </div>
      </div>

      {/* Info */}
      <div className="p-6">
        <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-600 transition-colors mb-2">
          {tour.title}
        </h3>

        <p className="text-gray-600 text-sm line-clamp-2 mb-4">
          {tour.description}
        </p>

        <div className="flex items-center text-sm text-gray-600 mb-4">
          <MapPin className="w-4 h-4 mr-1" />
          {tour.destination}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-sm mb-4">
          <div>
            <div className="text-gray-500">Duration</div>
            <div className="font-semibold">{tour.duration} days</div>
          </div>
          <div>
            <div className="text-gray-500">Difficulty</div>
            <div className="font-semibold">{tour.difficulty}</div>
          </div>
          <div>
            <div className="text-gray-500">Group</div>
            <div className="font-semibold">{tour.maxGroupSize}</div>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center text-yellow-500">
            <Star className="w-4 h-4 fill-current" />
            <span className="ml-1 text-gray-900 font-semibold">{tour.averageRating || 0}</span>
            <span className="ml-1 text-gray-500 text-sm">({tour.reviewCount || 0})</span>
          </div>
          <span className="text-orange-600 font-semibold text-sm flex items-center">
            View Details
            <ArrowRight className="w-4 h-4 ml-1" />
          </span>
        </div>
      </div>
    </div>
  );
};

const TouristDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchTours();
  }, []);

  const fetchTours = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/tours?verified=true');
      // Get top 6 tours based on rating
      const topTours = response.data.data.tours
        .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
        .slice(0, 6);
      setTours(topTours);
    } catch (error) {
      console.error('Failed to fetch tours:', error);
      toast.error('Failed to load tours');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/tours?search=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/tours');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <Layout>
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      
      {/* Welcome / Hero Section — Mountain background */}
      <div
        className="relative text-white overflow-hidden"
        style={{
          backgroundImage: `url(${MountainsBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 30%',
        }}
      >
        {/* Orange overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-orange-900/65 via-orange-700/55 to-orange-900/70"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-orange-100 text-lg">
                Ready to explore Nepal's wonders today?
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/30">
                <UserIcon className="w-12 h-12" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Upcoming Tours</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Star className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Completed Tours</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Messages</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Reviews Given</div>
          </div>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Find Your Next Adventure</h2>
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search tours or destinations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
            <button 
              onClick={handleSearch}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors"
            >
              Search
            </button>
          </div>
        </div>

        {/* Popular Tours */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Popular Tours</h2>
            <button 
              onClick={() => navigate('/tours')}
              className="text-orange-600 hover:text-orange-700 font-semibold"
            >
              View All →
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : tours.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <MapPin className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Tours Available Yet</h3>
              <p className="text-gray-600">
                Check back soon for amazing tour experiences!
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {tours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  onClick={() => navigate(`/tours/${tour.id}`)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Add Messages Widget */}
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Messages Widget - Takes 2 columns */}
          <div className="lg:col-span-2">
            <MessagesWidget />
          </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h3>
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No recent activity yet</p>
              <p className="text-sm">Start exploring tours to see your activity here!</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button 
                onClick={() => navigate('/tours')}
                className="w-full text-left px-4 py-3 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg font-medium transition-colors"
              >
                🗺️ Browse All Tours
              </button>
              <button 
              onClick={() => navigate('/trip-planner')}
              className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors"
            >
              🤖 Try AI Trip Planner
            </button>

            <button 
              onClick={() => navigate('/travel-buddy')}
              className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition-colors"
            >
              👥 Find Travel Buddies
            </button>
              <button className="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg font-medium transition-colors">
                👤 Find Guides
              </button>

                <button 
                onClick={() => navigate('/social')}
                className="w-full text-left px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 text-purple-700 rounded-lg font-medium transition-colors"
              >
                📱 Social Feed
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
    </Layout>
  );
};

export default TouristDashboard;