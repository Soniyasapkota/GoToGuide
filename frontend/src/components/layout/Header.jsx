import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, LogOut, Bell, MessageCircle, X, Home, DollarSign,
  Map, Sparkles, Plane, Calendar, User, TrendingUp
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useEffect, useState, useRef, useCallback } from 'react';
import axios from '../../config/axiosConfig';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../../config/notificationApi';

const Header = () => {
  const { user, logout } = useAuth();
  const { socket, newMessage, newMessageRequest } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount]           = useState(0);
  const [notifications, setNotifications]       = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const dropdownRef = useRef(null);
  // Track last fetch time to prevent duplicate fetches
  const lastFetchRef = useRef(0);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  // ── Fetch functions (stable, won't re-create on every render) ──────────
  const fetchNotifications = useCallback(async () => {
    try {
      const response = await getNotifications({ limit: 10 });
      setNotifications(response.data.data.notifications || []);
    } catch {}
  }, []);

  const fetchNotificationCount = useCallback(async () => {
    try {
      const response = await getUnreadCount();
      setNotificationCount(response.data.data.count || 0);
    } catch {}
  }, []);

  const fetchMessageBadge = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === 'TOURIST') {
        const response = await axios.get('/api/messages/unread-count');
        setUnreadCount(response.data.data.count || 0);
      } else if (user.role === 'GUIDE') {
        const response = await axios.get('/api/messages/requests/pending');
        setUnreadCount(response.data.data.requests?.length || 0);
      }
    } catch {}
  }, [user]);

  // ── On login / user change: fetch once, then poll slowly ────────────────
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setNotifications([]);
      setNotificationCount(0);
      return;
    }

    // Throttle: don't re-fetch if we fetched within the last 10 seconds
    // (prevents duplicate calls on React StrictMode double-mount)
    const now = Date.now();
    if (now - lastFetchRef.current < 10000) return;
    lastFetchRef.current = now;

    fetchNotifications();
    fetchNotificationCount();
    fetchMessageBadge();

    // Poll every 2 minutes — much less aggressive than 30s
    // Real-time updates come via socket events below
    const interval = setInterval(() => {
      fetchNotificationCount();
      fetchMessageBadge();
    }, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user?.id]); // only re-run when the actual user ID changes

  // ── Refresh when navigating back from payment pages ──────────────────────
  useEffect(() => {
    if (location.state?.refreshNotifications && user) {
      fetchNotifications();
      fetchNotificationCount();
    }
  }, [location.state]);

  // ── Real-time: new notification via socket ───────────────────────────────
  useEffect(() => {
    if (!socket) return;
    const handleNewNotification = (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setNotificationCount(prev => prev + 1);
    };
    socket.on('notification:new', handleNewNotification);
    return () => socket.off('notification:new', handleNewNotification);
  }, [socket]);

  // ── Real-time: new message bumps the badge instantly ────────────────────
  useEffect(() => {
    if (!newMessage) return;
    // Only increment if the message is for the current user and we're not on messages page
    if (newMessage.receiverId === user?.id && !location.pathname.startsWith('/messages')) {
      setUnreadCount(prev => prev + 1);
    }
  }, [newMessage]);

  // ── Real-time: new message request bumps guide badge ────────────────────
  useEffect(() => {
    if (!newMessageRequest) return;
    if (user?.role === 'GUIDE') {
      setUnreadCount(prev => prev + 1);
    }
  }, [newMessageRequest]);

  // ── Close dropdown on outside click ─────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notification) => {
    try {
      await markAsRead(notification.id);
      setNotifications(prev => prev.map(n =>
        n.id === notification.id ? { ...n, isRead: true } : n
      ));
      setNotificationCount(prev => Math.max(0, prev - 1));
      if (notification.link) navigate(notification.link);
      setShowNotifications(false);
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setNotificationCount(0);
    } catch {}
  };

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const getNotificationIcon = (type) => {
    const iconMap = {
      NEW_MESSAGE: MessageCircle,
      NEW_TOUR: Map,
      BOOKING_CONFIRMED: Calendar,
      BOOKING_CANCELLED: X,
      PAYMENT_SUCCESS: DollarSign,
      PAYMENT_FAILED: X
    };
    const IconComponent = iconMap[type] || Bell;
    return <IconComponent className="w-5 h-5" />;
  };

  const getNotificationColor = (type) => {
    const colors = {
      NEW_MESSAGE:        'text-blue-600 bg-blue-50',
      NEW_TOUR:           'text-emerald-600 bg-emerald-50',
      BOOKING_CONFIRMED:  'text-green-600 bg-green-50',
      BOOKING_CANCELLED:  'text-red-600 bg-red-50',
      PAYMENT_SUCCESS:    'text-amber-600 bg-amber-50',
      PAYMENT_FAILED:     'text-red-600 bg-red-50'
    };
    return colors[type] || 'text-gray-600 bg-gray-50';
  };

  const touristLinks = [
    { to: '/tourist/dashboard',  label: 'Home',      icon: Home },
    { to: '/budgets',            label: 'Budgets',   icon: DollarSign },
    { to: '/tours',              label: 'Tours',     icon: Map },
    { to: '/trip-planner',       label: 'AI Planner',icon: Sparkles },
    { to: '/tourist/my-trips',   label: 'My Trips',  icon: Plane },
    { to: '/tourist/bookings',   label: 'Bookings',  icon: Calendar },
    { to: '/messages',           label: 'Messages',  icon: MessageCircle, badge: unreadCount },
    { to: '/tourist/profile',    label: 'Profile',   icon: User },
  ];

  const guideLinks = [
    { to: '/guide/dashboard',        label: 'Dashboard', icon: Home },
    { to: '/guide/my-tours',         label: 'My Tours',  icon: Map },
    { to: '/guide/bookings',         label: 'Bookings',  icon: Calendar },
    { to: '/guide/message-requests', label: 'Messages',  icon: MessageCircle, badge: unreadCount },
    { to: '/guide/earnings',         label: 'Earnings',  icon: TrendingUp },
    { to: '/guide/profile',          label: 'Profile',   icon: User },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: Home },
    { to: '/admin/tours',     label: 'Tours',     icon: Map },
    { to: '/admin/revenue',   label: 'Revenue',   icon: DollarSign },
    { to: '/admin/profile',   label: 'Profile',   icon: User },
  ];

  const navLinks = !user ? [] :
    user.role === 'TOURIST' ? touristLinks :
    user.role === 'GUIDE'   ? guideLinks :
    user.role === 'ADMIN'   ? adminLinks : [];

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* LOGO */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl blur-sm group-hover:blur-md transition-all"></div>
              <div className="relative bg-gradient-to-br from-orange-500 to-rose-500 p-2.5 rounded-xl group-hover:scale-110 transition-transform">
                <MapPin className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-orange-600 to-rose-600 bg-clip-text text-transparent tracking-tight">
              GoToGuide
            </span>
          </Link>

          {/* DESKTOP NAV */}
          {user && (
            <nav className="hidden lg:flex items-center space-x-1">
              {navLinks.map((link) => {
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive(link.to)
                        ? 'bg-gradient-to-br from-orange-50 to-rose-50 text-orange-600 shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-orange-600'
                    }`}
                  >
                    <IconComponent className="w-4 h-4" strokeWidth={2} />
                    <span>{link.label}</span>
                    {link.badge > 0 && (
                      <span className="absolute -top-1 -right-1 bg-gradient-to-br from-red-500 to-rose-600 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 shadow-lg ring-2 ring-white">
                        {link.badge > 9 ? '9+' : link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* USER MENU */}
          <div className="flex items-center space-x-2">
            {user && (
              <>
                {/* NOTIFICATIONS DROPDOWN */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2.5 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all duration-200"
                  >
                    <Bell className="w-5 h-5" strokeWidth={2} />
                    {notificationCount > 0 && (
                      <span className="absolute top-1 right-1 bg-gradient-to-br from-red-500 to-rose-600 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 shadow-md ring-2 ring-white">
                        {notificationCount > 9 ? '9+' : notificationCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 top-14 w-96 max-h-[32rem] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50">
                      <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-br from-gray-50 to-white sticky top-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="p-2 bg-gradient-to-br from-orange-500 to-rose-500 rounded-lg">
                              <Bell className="w-4 h-4 text-white" strokeWidth={2.5} />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">Notifications</h3>
                              <p className="text-xs text-gray-500">
                                {notificationCount > 0 ? `${notificationCount} unread` : 'All caught up'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {notificationCount > 0 && (
                              <button
                                onClick={handleMarkAllRead}
                                className="text-xs text-orange-600 hover:text-orange-700 font-medium px-3 py-1.5 hover:bg-orange-50 rounded-lg transition-colors"
                              >
                                Mark all read
                              </button>
                            )}
                            <button
                              onClick={() => setShowNotifications(false)}
                              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4 text-gray-500" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="max-h-[26rem] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-5 py-16 text-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                              <Bell className="w-8 h-8 text-gray-400" strokeWidth={1.5} />
                            </div>
                            <p className="text-sm font-medium text-gray-900 mb-1">No notifications yet</p>
                            <p className="text-xs text-gray-500">We'll notify you when something new arrives</p>
                          </div>
                        ) : (
                          <div className="divide-y divide-gray-50">
                            {notifications.map((notification) => (
                              <button
                                key={notification.id}
                                onClick={() => handleNotificationClick(notification)}
                                className={`w-full px-5 py-4 hover:bg-gray-50 transition-colors text-left flex items-start gap-3 group ${
                                  !notification.isRead ? 'bg-gradient-to-r from-orange-50/50 to-transparent' : ''
                                }`}
                              >
                                <div className={`p-2.5 rounded-xl ${getNotificationColor(notification.type)} flex-shrink-0 group-hover:scale-110 transition-transform`}>
                                  {getNotificationIcon(notification.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2 mb-1">
                                    <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                                      {notification.title}
                                    </p>
                                    {!notification.isRead && (
                                      <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0 mt-1 ring-2 ring-orange-100"></div>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                    {notification.message}
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    {getTimeAgo(notification.createdAt)}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User name */}
                <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-rose-500 rounded-lg flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                      {user.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-700">{user.name}</span>
                </div>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-gray-600 hover:text-red-600 px-3 py-2 rounded-xl hover:bg-red-50 transition-all font-medium text-sm"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}

            {!user && (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-orange-600 transition-colors">
                  Login
                </Link>
                <Link to="/get-started" className="px-5 py-2.5 text-sm font-medium bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-xl hover:shadow-lg hover:scale-105 transition-all shadow-sm">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* MOBILE NAV */}
        {user && (
          <div className="lg:hidden pb-3 pt-2">
            <nav className="flex overflow-x-auto gap-2 no-scrollbar">
              {navLinks.map((link) => {
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`relative flex items-center gap-2 text-xs px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                      isActive(link.to)
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md'
                        : 'text-gray-600 bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <IconComponent className="w-4 h-4" strokeWidth={2} />
                    <span>{link.label}</span>
                    {link.badge > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 ring-2 ring-white">
                        {link.badge > 9 ? '9+' : link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </header>
  );
};

export default Header;