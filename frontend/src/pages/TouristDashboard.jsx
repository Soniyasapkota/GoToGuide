import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MapPin, Search, Star, Calendar, User as UserIcon,
  MessageCircle, TrendingUp, Clock, ArrowRight, CheckCircle
} from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import MessagesWidget from '../components/tourist/MessagesWidget';
import toast from 'react-hot-toast';
import MountainsBg from '../assets/Mountains.png';
import { DualPrice } from '../utils/currency';

/* ── Small inline TourCard used only on this page ───────────────────── */
const TourCard = ({ tour, onClick }) => (
  <div
    onClick={onClick}
    className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-xl transition-all cursor-pointer group"
  >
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
      <div className="absolute top-4 left-4">
        <span className="bg-green-600 text-white text-xs font-semibold px-3 py-1 rounded-full">✓ Verified</span>
      </div>
      <div className="absolute top-4 right-4 bg-white/90 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">
        <DualPrice usd={tour.price} />
      </div>
    </div>
    <div className="p-6">
      <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-600 transition-colors mb-2">
        {tour.title}
      </h3>
      <p className="text-gray-600 text-sm line-clamp-2 mb-4">{tour.description}</p>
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
          <span className="ml-1 text-gray-900 font-semibold">{tour.averageRating?.toFixed(1) || '0.0'}</span>
          <span className="ml-1 text-gray-500 text-sm">({tour.reviewCount || 0})</span>
        </div>
        <span className="text-orange-600 font-semibold text-sm flex items-center">
          View Details <ArrowRight className="w-4 h-4 ml-1" />
        </span>
      </div>
    </div>
  </div>
);

/* ── Stat card ───────────────────────────────────────────────────────── */
const StatCard = ({ icon: Icon, iconBg, iconColor, value, label, loading }) => (
  <div className="bg-white rounded-xl shadow-sm p-6">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 ${iconBg} rounded-lg flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
    </div>
    {loading ? (
      <div className="w-10 h-7 bg-gray-200 rounded animate-pulse mb-1" />
    ) : (
      <div className="text-2xl font-bold text-gray-900 mb-1">{value}</div>
    )}
    <div className="text-gray-600 text-sm">{label}</div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════
   Main component
═══════════════════════════════════════════════════════════════════════ */
const TouristDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tours, setTours]           = useState([]);
  const [toursLoading, setToursLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Dashboard stats
  const [stats, setStats]           = useState({
    upcoming: 0,
    completed: 0,
    messages: 0,
    reviews: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Recent bookings for activity feed
  const [recentBookings, setRecentBookings] = useState([]);

  /* ── Fetch top tours ─────────────────────────────────────────────── */
  useEffect(() => {
    const fetchTours = async () => {
      setToursLoading(true);
      try {
        const res = await axios.get('/api/tours?verified=true');
        const topTours = res.data.data.tours
          .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
          .slice(0, 6);
        setTours(topTours);
      } catch {
        toast.error('Failed to load tours');
      } finally {
        setToursLoading(false);
      }
    };
    fetchTours();
  }, []);

  /* ── Fetch dashboard stats ───────────────────────────────────────── */
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        // Run all three requests in parallel
        const [bookingsRes, unreadRes] = await Promise.allSettled([
          axios.get('/api/bookings/my-bookings'),
          axios.get('/api/messages/unread-count'),
        ]);

        // Bookings → upcoming + completed + reviews given
        let upcoming = 0, completed = 0, reviewsGiven = 0;
        let recent = [];
        if (bookingsRes.status === 'fulfilled') {
          const bookings = bookingsRes.value.data.data.bookings || [];
          const now = new Date();
          upcoming  = bookings.filter(b =>
            ['PENDING', 'CONFIRMED'].includes(b.status) &&
            new Date(b.tour?.availability?.[0]?.startDate || b.createdAt) >= now
          ).length;
          // fallback: just count CONFIRMED/PENDING as upcoming if no date available
          if (upcoming === 0) {
            upcoming = bookings.filter(b => ['PENDING', 'CONFIRMED'].includes(b.status)).length;
          }
          completed = bookings.filter(b => b.status === 'COMPLETED').length;
          reviewsGiven = bookings.filter(b => b.review).length;
          recent = bookings.slice(0, 4);
        }

        // Unread messages
        let messages = 0;
        if (unreadRes.status === 'fulfilled') {
          messages = unreadRes.value.data.data?.count ?? 0;
        }

        setStats({ upcoming, completed, messages, reviews: reviewsGiven });
        setRecentBookings(recent);
      } catch (err) {
        console.error('Failed to load stats', err);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, []);

  /* ── Helpers ─────────────────────────────────────────────────────── */
  const handleSearch = () => {
    const q = searchQuery.trim();
    navigate(q ? `/tours?search=${encodeURIComponent(q)}` : '/tours');
  };

  const getStatusBadge = (status) => {
    const map = {
      PENDING:   { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pending' },
      CONFIRMED: { bg: 'bg-green-100',  text: 'text-green-700',  label: 'Confirmed' },
      COMPLETED: { bg: 'bg-blue-100',   text: 'text-blue-700',   label: 'Completed' },
      CANCELLED: { bg: 'bg-red-100',    text: 'text-red-700',    label: 'Cancelled' },
    };
    const s = map[status] || { bg: 'bg-gray-100', text: 'text-gray-700', label: status };
    return (
      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${s.bg} ${s.text}`}>
        {s.label}
      </span>
    );
  };

  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">

        {/* ── Hero / Welcome ─────────────────────────────────────────── */}
        <div
          className="relative text-white overflow-hidden"
          style={{ backgroundImage: `url(${MountainsBg})`, backgroundSize: 'cover', backgroundPosition: 'center 30%' }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-orange-900/65 via-orange-700/55 to-orange-900/70" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name}! 👋</h1>
                <p className="text-orange-100 text-lg">Ready to explore Nepal's wonders today?</p>
              </div>
              <div className="hidden md:block">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/30">
                  {user?.profileImage
                    ? <img src={user.profileImage} alt="profile" className="w-full h-full rounded-full object-cover" />
                    : <UserIcon className="w-12 h-12" />
                  }
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* ── Stats Cards ──────────────────────────────────────────── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon={Calendar}
              iconBg="bg-blue-100" iconColor="text-blue-600"
              value={stats.upcoming} label="Upcoming Tours"
              loading={statsLoading}
            />
            <StatCard
              icon={CheckCircle}
              iconBg="bg-green-100" iconColor="text-green-600"
              value={stats.completed} label="Completed Tours"
              loading={statsLoading}
            />
            <StatCard
              icon={MessageCircle}
              iconBg="bg-purple-100" iconColor="text-purple-600"
              value={stats.messages} label="Unread Messages"
              loading={statsLoading}
            />
            <StatCard
              icon={Star}
              iconBg="bg-orange-100" iconColor="text-orange-600"
              value={stats.reviews} label="Reviews Given"
              loading={statsLoading}
            />
          </div>

          {/* ── Search ───────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Find Your Next Adventure</h2>
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tours or destinations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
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

            {/* Category shortcut pills */}
            <div className="flex flex-wrap gap-2 mt-4">
              {[
                { label: '🥾 Hiking',    cat: 'HIKING' },
                { label: '⛺ Trekking',  cat: 'TREKKING' },
                { label: '🏛️ Historical', cat: 'HISTORICAL' },
                { label: '🏙️ City Tour', cat: 'CITY_TOUR' },
                { label: '🦁 Wildlife',  cat: 'WILDLIFE' },
                { label: '🎭 Cultural',  cat: 'CULTURAL' },
              ].map(({ label, cat }) => (
                <button
                  key={cat}
                  onClick={() => navigate(`/tours?category=${cat}`)}
                  className="text-sm px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-full font-medium transition-colors border border-orange-200"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Popular Tours ─────────────────────────────────────────── */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Popular Tours</h2>
              <button onClick={() => navigate('/tours')} className="text-orange-600 hover:text-orange-700 font-semibold">
                View All →
              </button>
            </div>

            {toursLoading ? (
              <div className="flex justify-center py-20">
                <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : tours.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <MapPin className="w-20 h-20 mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No Tours Available Yet</h3>
                <p className="text-gray-600">Check back soon for amazing tour experiences!</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6">
                {tours.map(tour => (
                  <TourCard key={tour.id} tour={tour} onClick={() => navigate(`/tours/${tour.id}`)} />
                ))}
              </div>
            )}
          </div>

          {/* ── Bottom section: Messages + Activity + Quick Actions ───── */}
          <div className="grid lg:grid-cols-3 gap-6 mb-8">

            {/* Messages widget */}
            <div className="lg:col-span-2">
              <MessagesWidget />
            </div>

            {/* Right column: Recent Activity + Quick Actions */}
            <div className="flex flex-col gap-6">

              {/* Recent Activity */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Bookings</h3>
                {statsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : recentBookings.length === 0 ? (
                  <div className="text-center py-6 text-gray-500">
                    <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No bookings yet</p>
                    <p className="text-xs mt-1">Start exploring tours!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentBookings.map(b => (
                      <div
                        key={b.id}
                        onClick={() => navigate('/tourist/bookings')}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-orange-50 cursor-pointer transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{b.tour?.title || 'Tour'}</p>
                          <p className="text-xs text-gray-500">{new Date(b.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="ml-2 flex-shrink-0">{getStatusBadge(b.status)}</div>
                      </div>
                    ))}
                    <button
                      onClick={() => navigate('/tourist/bookings')}
                      className="w-full text-sm text-orange-600 hover:text-orange-700 font-semibold pt-1"
                    >
                      View all bookings →
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Actions */}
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
                    🤖 AI Trip Planner
                  </button>
                  <button
                    onClick={() => navigate('/tourist/bookings')}
                    className="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg font-medium transition-colors"
                  >
                    📋 My Bookings
                  </button>
                  <button
                    onClick={() => navigate('/messages')}
                    className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition-colors"
                  >
                    💬 Messages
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