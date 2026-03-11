import { Link, useNavigate, useLocation } from 'react-router-dom';
import { MapPin, LogOut, Bell, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useEffect, useState } from 'react';
import axios from '../../config/axiosConfig';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Active link checker
  const isActive = (path) => {
    // Check if current path starts with the link path (for nested routes)
    if (path === '/') return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  // ✅ Fetch unread counts for both TOURIST and GUIDE
  useEffect(() => {
    if (user) {
      if (user.role === 'TOURIST') {
        fetchTouristUnreadCount();
        const interval = setInterval(fetchTouristUnreadCount, 30000);
        return () => clearInterval(interval);
      } else if (user.role === 'GUIDE') {
        fetchGuideUnreadRequests();
        const interval = setInterval(fetchGuideUnreadRequests, 30000);
        return () => clearInterval(interval);
      }
    }
  }, [user]);

  const fetchTouristUnreadCount = async () => {
    try {
      const response = await axios.get('/api/messages/unread-count');
      setUnreadCount(response.data.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  const fetchGuideUnreadRequests = async () => {
    try {
      const response = await axios.get('/api/messages/requests/pending');
      setUnreadCount(response.data.data.requests?.length || 0);
    } catch (error) {
      console.error('Failed to fetch guide requests:', error);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // TOURIST NAVIGATION - Updated with new social features
  // ════════════════════════════════════════════════════════════════
  const touristLinks = [
    { to: '/tourist/dashboard', label: 'Home', icon: '🏠' },
    { to: '/social', label: 'Social', icon: '👥', highlight: true },
    { to: '/budgets', label: 'Budgets', icon: '💰' },
    { to: '/tours', label: 'Tours', icon: '🗺️' },
    { to: '/trip-planner', label: 'AI Planner', icon: '🤖' },
    { to: '/tourist/bookings', label: 'Bookings', icon: '📅' },
    {
      to: '/social/messages',
      label: 'Messages',
      icon: <MessageCircle className="w-4 h-4 inline" />,
      badge: unreadCount,
    },
    { to: '/tourist/profile', label: 'Profile', icon: '👤' },
  ];

  // ════════════════════════════════════════════════════════════════
  // GUIDE NAVIGATION - Same as before
  // ════════════════════════════════════════════════════════════════
  const guideLinks = [
    { to: '/guide/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/guide/my-tours', label: 'My Tours', icon: '🗺️' },
    { to: '/guide/bookings', label: 'Bookings', icon: '📅' },
    { 
      to: '/guide/message-requests', 
      label: 'Messages', 
      icon: <MessageCircle className="w-4 h-4 inline" />,
      badge: unreadCount
    },
    { to: '/guide/earnings', label: 'Earnings', icon: '💰' },
    { to: '/guide/profile', label: 'Profile', icon: '👤' },
  ];

  // ════════════════════════════════════════════════════════════════
  // ADMIN NAVIGATION
  // ════════════════════════════════════════════════════════════════
  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/admin/users', label: 'Users', icon: '👥' },
    { to: '/admin/tours', label: 'Tours', icon: '🗺️' },
    { to: '/admin/revenue', label: 'Revenue', icon: '💰' },
    { to: '/admin/profile', label: 'Profile', icon: '👤' },
  ];

  const getNavigationLinks = () => {
    if (!user) return [];

    switch (user.role) {
      case 'TOURIST':
        return touristLinks;
      case 'GUIDE':
        return guideLinks;
      case 'ADMIN':
        return adminLinks;
      default:
        return [];
    }
  };

  const navLinks = getNavigationLinks();

  return (
    <header className="bg-white shadow-md sticky top-0 z-50 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between">
          {/* ════════════════════════════════════════ */}
          {/* LOGO                                     */}
          {/* ════════════════════════════════════════ */}
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="bg-gradient-to-br from-orange-500 to-rose-500 p-2 rounded-xl group-hover:scale-110 transition-transform">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">
              GoToGuide
            </span>
          </Link>

          {/* ════════════════════════════════════════ */}
          {/* DESKTOP NAVIGATION                       */}
          {/* ════════════════════════════════════════ */}
          {user && (
            <nav className="hidden lg:flex items-center space-x-1">
              {navLinks.slice(0, 8).map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`relative px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                    isActive(link.to)
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-orange-600'
                  } ${link.highlight ? 'ring-2 ring-orange-200' : ''}`}
                >
                  <span className="mr-1">{typeof link.icon === 'string' ? link.icon : link.icon}</span>
                  {link.label}

                  {/* Badge */}
                  {link.badge > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 shadow-lg animate-pulse">
                      {link.badge > 9 ? '9+' : link.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          )}

          {/* ════════════════════════════════════════ */}
          {/* USER MENU                                */}
          {/* ════════════════════════════════════════ */}
          <div className="flex items-center space-x-3">
            {user && (
              <>
                {/* Notifications (placeholder) */}
                <button className="relative p-2 text-gray-600 hover:text-orange-600 hover:bg-gray-50 rounded-lg transition-colors">
                  <Bell className="w-5 h-5" />
                  {/* Uncomment when you add notifications */}
                  {/* <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span> */}
                </button>

                {/* User name */}
                <span className="hidden md:inline text-sm font-semibold text-gray-700 bg-gray-50 px-3 py-2 rounded-lg">
                  {user.name}
                </span>

                {/* Logout button */}
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-gray-600 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 transition-all font-semibold text-sm"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}

            {!user && (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-bold text-gray-700 hover:text-orange-600 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/get-started"
                  className="px-4 py-2 text-sm font-bold bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-lg hover:opacity-90 transition-all shadow-sm"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════ */}
        {/* MOBILE NAVIGATION                        */}
        {/* ════════════════════════════════════════ */}
        {user && (
          <nav className="lg:hidden mt-3 pb-2 flex overflow-x-auto gap-2 scrollbar-hide">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative text-xs px-3 py-2 rounded-lg font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                  isActive(link.to)
                    ? 'bg-orange-500 text-white shadow-md'
                    : 'text-gray-600 bg-gray-50 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                <span className="mr-1">{typeof link.icon === 'string' ? link.icon : link.icon}</span>
                {link.label}

                {/* Badge */}
                {link.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                    {link.badge > 9 ? '9+' : link.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {/* Add custom scrollbar styles */}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </header>
  );
};

export default Header;