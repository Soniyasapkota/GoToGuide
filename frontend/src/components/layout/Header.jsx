import { Link, useNavigate, useLocation } from 'react-router-dom';
import { MapPin, LogOut } from 'lucide-react';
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

  // ✅ Active link checker
  const isActive = (path) => location.pathname === path;

  // ✅ Fetch unread count (only tourist)
  useEffect(() => {
    if (user && user.role === 'TOURIST') {
      fetchUnreadCount();

      const interval = setInterval(() => {
        fetchUnreadCount();
      }, 30000); // every 30 sec

      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get('/api/messages/unread-count');
      setUnreadCount(response.data.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  // Tourist navigation
  const touristLinks = [
    { to: '/tourist/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/tours', label: 'Browse Tours', icon: '🗺️' },
    { to: '/tourist/bookings', label: 'My Bookings', icon: '📅' },
    {
      to: '/tourist/messages',
      label: 'Messages',
      icon: '💬',
      badge: unreadCount,
    },
    { to: '/tourist/profile', label: 'Profile', icon: '👤' },
  ];

  // Guide navigation
  const guideLinks = [
    { to: '/guide/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/guide/my-tours', label: 'My Tours', icon: '🗺️' },
    { to: '/guide/bookings', label: 'Bookings', icon: '📅' },
    { to: '/guide/profile', label: 'Profile', icon: '👤' },
  ];

  // Admin navigation
  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '🏠' },
    { to: '/admin/users', label: 'Users', icon: '👥' },
    { to: '/admin/tours', label: 'Tours', icon: '🗺️' },
    { to: '/admin/bookings', label: 'Bookings', icon: '📅' },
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
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>

          {/* Desktop Navigation */}
          {user && (
            <nav className="hidden md:flex items-center space-x-2">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`relative px-4 py-2 rounded-lg font-medium transition-all ${
                    isActive(link.to)
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-orange-600'
                  }`}
                >
                  <span className="mr-1">{link.icon}</span>
                  {link.label}

                  {/* Badge */}
                  {link.badge > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                      {link.badge > 9 ? '9+' : link.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          )}

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {user && (
              <>
                <span className="hidden sm:inline text-sm text-gray-600">
                  {user.name}
                </span>

                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {user && (
          <nav className="md:hidden mt-4 flex flex-wrap gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative text-sm px-3 py-2 rounded-lg font-medium transition-all ${
                  isActive(link.to)
                    ? 'bg-orange-50 text-orange-600'
                    : 'text-gray-600 bg-gray-50 hover:text-orange-600'
                }`}
              >
                <span className="mr-1">{link.icon}</span>
                {link.label}

                {/* Badge */}
                {link.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-4 flex items-center justify-center px-1">
                    {link.badge > 9 ? '9+' : link.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
