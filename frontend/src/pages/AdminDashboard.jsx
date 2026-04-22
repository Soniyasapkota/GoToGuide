import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Users, MapPin, CheckCircle, XCircle, Clock, Eye,
  TrendingUp, DollarSign, BarChart2, Search, AlertTriangle,
  ChevronRight, RefreshCw, Download, Ban, UserCheck,
  FileText, Star, Calendar, Wallet, Filter, X, ChevronLeft
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD } from '../utils/currency';

// ─── Mini Bar Chart ──────────────────────────────────────────────────────────
const BarChart = ({ data = [], labels = [], color = '#f97316', height = 100 }) => {
  const max = Math.max(...data, 1);
  const [hover, setHover] = useState(null);
  return (
    <div className="relative flex items-end gap-1" style={{ height }}>
      {data.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center justify-end group relative"
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          {hover === i && (
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
              {labels[i]}: {v}
            </div>
          )}
          <div className="w-full rounded-t transition-all"
            style={{ height: `${Math.max((v / max) * (height - 20), 4)}px`, backgroundColor: hover === i ? '#ea580c' : color, opacity: hover === null || hover === i ? 1 : 0.5 }} />
          <span className="text-xs text-gray-400 mt-1 truncate w-full text-center">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Stat Card ───────────────────────────────────────────────────────────────
const StatCard = ({ icon: Icon, iconBg, iconColor, value, label, sub, onClick, badge, badgeColor }) => (
  <div onClick={onClick} className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-5 ${onClick ? 'cursor-pointer hover:shadow-md hover:border-orange-200 transition-all' : ''}`}>
    <div className="flex items-start justify-between mb-3">
      <div className={`w-11 h-11 ${iconBg} rounded-xl flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      {badge !== undefined && (
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${badgeColor || 'bg-orange-100 text-orange-700'}`}>{badge}</span>
      )}
    </div>
    <div className="text-2xl font-bold text-gray-900 mb-0.5">{value}</div>
    <div className="text-sm text-gray-500">{label}</div>
    {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
  </div>
);

// ─── Role Badge ──────────────────────────────────────────────────────────────
const RoleBadge = ({ role }) => {
  const cfg = { TOURIST: 'bg-blue-100 text-blue-700', GUIDE: 'bg-orange-100 text-orange-700', ADMIN: 'bg-purple-100 text-purple-700' };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg[role] || 'bg-gray-100 text-gray-600'}`}>{role}</span>;
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const cfg = {
    APPROVED:  'bg-green-100 text-green-700',
    PENDING:   'bg-yellow-100 text-yellow-700',
    REJECTED:  'bg-red-100 text-red-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    COMPLETED: 'bg-blue-100 text-blue-700',
    CANCELLED: 'bg-red-100 text-red-700',
  };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg[status] || 'bg-gray-100 text-gray-600'}`}>{status}</span>;
};

// ─── User Detail Modal ───────────────────────────────────────────────────────
const UserDetailModal = ({ userId, currentUserId, onClose, onSuspend, onUnsuspend }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`/api/admin/users/${userId}`)
      .then(r => setUser(r.data.data.user))
      .catch(() => toast.error('Failed to load user'))
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">User Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : user ? (
          <div className="p-6 space-y-5">
            {/* Identity */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                {user.profileImage
                  ? <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
                  : <span className="text-2xl font-bold text-orange-600">{user.name?.[0]?.toUpperCase()}</span>}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-xl font-bold text-gray-900">{user.name}</h4>
                  <RoleBadge role={user.role} />
                  {user.isSuspended && <span className="text-xs bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">SUSPENDED</span>}
                </div>
                <p className="text-sm text-gray-500">{user.email}</p>
                {user.phone && <p className="text-sm text-gray-400">{user.phone}</p>}
              </div>
            </div>

            {/* Suspension notice */}
            {user.isSuspended && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-red-800 mb-1">Account Suspended</p>
                <p className="text-sm text-red-700">{user.suspendReason}</p>
                <p className="text-xs text-red-500 mt-1">Since {new Date(user.suspendedAt).toLocaleDateString()}</p>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {user.role === 'TOURIST' && (
                <div className="bg-blue-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-blue-700">{user._count?.touristBookings || 0}</p>
                  <p className="text-xs text-blue-600">Bookings</p>
                </div>
              )}
              {user.role === 'GUIDE' && (
                <div className="bg-orange-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-orange-700">{user._count?.guideTours || 0}</p>
                  <p className="text-xs text-orange-600">Tours</p>
                </div>
              )}
              <div className="bg-amber-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-amber-700">{user._count?.reviews || 0}</p>
                <p className="text-xs text-amber-600">Reviews</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xs font-bold text-gray-700">{new Date(user.createdAt).toLocaleDateString()}</p>
                <p className="text-xs text-gray-500">Joined</p>
              </div>
            </div>

            {/* Account status */}
            <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Email verified</span>
                <span className={user.isEmailVerified ? 'text-green-600 font-medium' : 'text-red-500 font-medium'}>
                  {user.isEmailVerified ? '✓ Yes' : '✗ No'}
                </span>
              </div>
              {user.role === 'GUIDE' && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Guide verified</span>
                  <StatusBadge status={user.guideVerificationStatus || 'PENDING'} />
                </div>
              )}
              {user.city && <div className="flex justify-between"><span className="text-gray-500">Location</span><span className="text-gray-700">{user.city}{user.country ? `, ${user.country}` : ''}</span></div>}
            </div>

            {/* Recent activity */}
            {user.touristBookings?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Recent Bookings</p>
                <div className="space-y-2">
                  {user.touristBookings.map(b => (
                    <div key={b.id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                      <span className="text-gray-700 truncate flex-1 mr-2">{b.tour?.title}</span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={b.status} />
                        <span className="text-gray-500 text-xs">{formatUSD(b.totalAmount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {user.guideTours?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Tours</p>
                <div className="space-y-2">
                  {user.guideTours.map(t => (
                    <div key={t.id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                      <span className="text-gray-700 truncate flex-1 mr-2">{t.title}</span>
                      <StatusBadge status={t.verificationStatus} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              {user.isSuspended ? (
                <button onClick={() => onUnsuspend(user)} className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold transition-colors">
                  <UserCheck className="w-4 h-4" /> Reinstate Account
                </button>
              ) : user.id === currentUserId ? (
                <div className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-400 py-3 rounded-xl font-semibold cursor-not-allowed text-sm">
                  <Ban className="w-4 h-4" /> Cannot Suspend Your Own Account
                </div>
              ) : (
                <button onClick={() => onSuspend(user)} className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold transition-colors">
                  <Ban className="w-4 h-4" /> Suspend Account
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="p-6 text-center text-gray-500">User not found</p>
        )}
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════
const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [pendingGuides, setPendingGuides] = useState([]);
  const [users, setUsers] = useState([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSuspendedFilter, setUserSuspendedFilter] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [pendingTours, setPendingTours] = useState([]);

  // Fetch overview stats
  useEffect(() => {
    Promise.all([
      axios.get('/api/admin/stats'),
      axios.get('/api/admin/guides/pending'),
    ]).then(([statsRes, guidesRes]) => {
      setStats(statsRes.data.data);
      setPendingGuides(guidesRes.data.data.guides);
    }).catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  // Fetch users when tab active
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams({ page: userPage, limit: 20 });
      if (userSearch) params.set('search', userSearch);
      if (userRoleFilter) params.set('role', userRoleFilter);
      if (userSuspendedFilter) params.set('suspended', 'true');
      const res = await axios.get(`/api/admin/users?${params}`);
      setUsers(res.data.data.users);
      setUserTotal(res.data.data.total);
    } catch { toast.error('Failed to load users'); }
    finally { setUsersLoading(false); }
  }, [userPage, userSearch, userRoleFilter, userSuspendedFilter]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
  }, [activeTab, fetchUsers]);

  // Fetch pending tours
  useEffect(() => {
    if (activeTab === 'tours') {
      axios.get('/api/admin/tours/pending')
        .then(r => setPendingTours(r.data.data.tours || []))
        .catch(() => toast.error('Failed to load tours'));
    }
  }, [activeTab]);

  const handleApproveGuide = async (guideId) => {
    if (!confirm('Approve this guide?')) return;
    try {
      await axios.put(`/api/admin/guides/${guideId}/approve`);
      toast.success('Guide approved!');
      setPendingGuides(prev => prev.filter(g => g.id !== guideId));
      setStats(prev => prev ? { ...prev, users: { ...prev.users, pendingGuides: prev.users.pendingGuides - 1, approvedGuides: prev.users.approvedGuides + 1 } } : prev);
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to approve'); }
  };

  const handleRejectGuide = async (guideId) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    try {
      await axios.put(`/api/admin/guides/${guideId}/reject`, { reason });
      toast.success('Guide rejected');
      setPendingGuides(prev => prev.filter(g => g.id !== guideId));
    } catch { toast.error('Failed to reject'); }
  };

  const handleApproveTour = async (tourId) => {
    if (!confirm('Approve this tour?')) return;
    try {
      await axios.put(`/api/admin/tours/${tourId}/approve`);
      toast.success('Tour approved!');
      setPendingTours(prev => prev.filter(t => t.id !== tourId));
    } catch (error) { toast.error(error.response?.data?.message || 'Failed'); }
  };

  const handleRejectTour = async (tourId) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    try {
      await axios.put(`/api/admin/tours/${tourId}/reject`, { reason });
      toast.success('Tour rejected');
      setPendingTours(prev => prev.filter(t => t.id !== tourId));
    } catch { toast.error('Failed to reject'); }
  };

  const handleSuspend = async (targetUser) => {
    if (targetUser.id === user.id) {
      toast.error("You cannot suspend your own account.");
      return;
    }
    const reason = prompt(`Reason for suspending ${targetUser.name}:`);
    if (!reason) return;
    try {
      await axios.put(`/api/admin/users/${targetUser.id}/suspend`, { reason });
      toast.success(`${targetUser.name} suspended`);
      setSelectedUserId(null);
      if (activeTab === 'users') fetchUsers();
    } catch (error) { toast.error(error.response?.data?.message || 'Failed'); }
  };

  const handleUnsuspend = async (targetUser) => {
    if (!confirm(`Reinstate ${targetUser.name}'s account?`)) return;
    try {
      await axios.put(`/api/admin/users/${targetUser.id}/unsuspend`);
      toast.success(`${targetUser.name} reinstated`);
      setSelectedUserId(null);
      if (activeTab === 'users') fetchUsers();
    } catch { toast.error('Failed to reinstate'); }
  };

  const TABS = [
    { id: 'overview', label: 'Overview',      icon: BarChart2 },
    { id: 'guides',   label: `Guides ${stats?.users?.pendingGuides > 0 ? `(${stats.users.pendingGuides})` : ''}`, icon: Shield },
    { id: 'tours',    label: 'Tours',          icon: MapPin },
    { id: 'users',    label: 'Users',          icon: Users },
    { id: 'revenue',  label: 'Revenue',        icon: DollarSign },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center">
          <div className="w-14 h-14 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* ── Hero ── */}
          <div className="relative bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 rounded-2xl p-7 mb-8 overflow-hidden">
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)' }} />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
                  <span className="bg-white/20 text-white text-xs px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" /> Super Admin
                  </span>
                </div>
                <p className="text-orange-100 text-sm">Platform overview & management — GoToGuide</p>
                <div className="flex flex-wrap gap-4 mt-3 text-white/90 text-sm font-medium">
                  <span>👥 {(stats?.users?.totalTourists || 0) + (stats?.users?.totalGuides || 0)} users</span>
                  <span>🗺 {stats?.tours?.totalTours || 0} active tours</span>
                  <span>💰 {formatUSD(stats?.revenue?.totalRevenue || 0)} revenue</span>
                  {stats?.users?.pendingGuides > 0 && (
                    <span className="bg-white/20 px-2 py-0.5 rounded-full">⚠ {stats.users.pendingGuides} guide(s) pending</span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => navigate('/admin/revenue')}
                  className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors border border-white/30">
                  <Wallet className="w-4 h-4" /> Withdrawals
                </button>
              </div>
            </div>
          </div>

          {/* ── Tab Nav ── */}
          <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100 mb-7 flex-wrap">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === id ? 'bg-orange-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {/* ══════════════════ OVERVIEW ══════════════════ */}
          {activeTab === 'overview' && stats && (
            <>
              {/* KPI row 1 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <StatCard icon={Users}       iconBg="bg-blue-50"   iconColor="text-blue-600"
                  value={stats.users.totalTourists}  label="Tourists"
                  sub={`+${stats.users.newUsersThisMonth} this month`}
                  onClick={() => { setActiveTab('users'); setUserRoleFilter('TOURIST'); }} />
                <StatCard icon={Shield}      iconBg="bg-orange-50" iconColor="text-orange-600"
                  value={stats.users.approvedGuides} label="Active Guides"
                  badge={stats.users.pendingGuides > 0 ? `${stats.users.pendingGuides} pending` : undefined}
                  onClick={() => setActiveTab('guides')} />
                <StatCard icon={MapPin}      iconBg="bg-green-50"  iconColor="text-green-600"
                  value={stats.tours.totalTours}     label="Active Tours"
                  onClick={() => setActiveTab('tours')} />
                <StatCard icon={AlertTriangle} iconBg="bg-red-50"  iconColor="text-red-500"
                  value={stats.users.suspendedUsers} label="Suspended Users"
                  badgeColor={stats.users.suspendedUsers > 0 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}
                  onClick={() => { setActiveTab('users'); setUserSuspendedFilter(true); }} />
              </div>

              {/* KPI row 2 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <StatCard icon={Calendar}    iconBg="bg-purple-50" iconColor="text-purple-600"
                  value={stats.bookings.totalBookings}    label="Total Bookings"
                  sub={`${stats.bookings.confirmedBookings} confirmed`} />
                <StatCard icon={CheckCircle} iconBg="bg-teal-50"   iconColor="text-teal-600"
                  value={stats.bookings.completedBookings} label="Completed Tours" />
                <StatCard icon={DollarSign}  iconBg="bg-green-50"  iconColor="text-green-600"
                  value={formatUSD(stats.revenue.totalRevenue)} label="Total Revenue"
                  sub={`${formatUSD(stats.revenue.revenueThisMonth)} this month`}
                  onClick={() => navigate('/admin/revenue')} />
                <StatCard icon={Wallet}      iconBg="bg-amber-50"  iconColor="text-amber-600"
                  value={stats.withdrawals.pendingWithdrawals} label="Pending Withdrawals"
                  badge={stats.withdrawals.pendingWithdrawals > 0 ? 'Action needed' : undefined}
                  onClick={() => navigate('/admin/revenue')} />
              </div>

              {/* Charts */}
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-bold text-gray-900">Monthly Bookings</h3>
                    <span className="text-xs text-gray-400">Last 6 months</span>
                  </div>
                  <BarChart data={stats.chart.bookings} labels={stats.chart.labels} color="#f97316" height={120} />
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-bold text-gray-900">Monthly Revenue (USD)</h3>
                    <span className="text-xs text-gray-400">Platform fees</span>
                  </div>
                  <BarChart data={stats.chart.revenue} labels={stats.chart.labels} color="#16a34a" height={120} />
                </div>
              </div>

              {/* Booking status breakdown */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-bold text-gray-900 mb-5">Booking Status Breakdown</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Confirmed',  value: stats.bookings.confirmedBookings,  color: 'bg-green-500' },
                    { label: 'Completed',  value: stats.bookings.completedBookings,  color: 'bg-blue-500' },
                    { label: 'Cancelled',  value: stats.bookings.cancelledBookings,  color: 'bg-red-400' },
                    { label: 'Total',      value: stats.bookings.totalBookings,       color: 'bg-orange-500' },
                  ].map(({ label, value, color }) => {
                    const pct = stats.bookings.totalBookings > 0 ? Math.round((value / stats.bookings.totalBookings) * 100) : 0;
                    return (
                      <div key={label} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{label}</span>
                          <span className="font-bold text-gray-900">{value}</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-xs text-gray-400">{pct}%</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ══════════════════ GUIDES ══════════════════ */}
          {activeTab === 'guides' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Pending Guide Verifications</h2>
                {pendingGuides.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-semibold">
                    {pendingGuides.length} pending
                  </span>
                )}
              </div>

              {pendingGuides.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-200" />
                  <p className="font-medium text-gray-500">All clear — no pending verifications</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingGuides.map(guide => (
                    <div key={guide.id} className="border border-gray-100 rounded-xl p-6 hover:border-orange-200 transition-colors">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                            <span className="text-orange-600 font-bold text-lg">{guide.name?.[0]?.toUpperCase()}</span>
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900">{guide.name}</h3>
                            <p className="text-sm text-gray-500">{guide.email}</p>
                          </div>
                        </div>
                        <div className="text-right text-sm text-gray-400">
                          <p>Joined {new Date(guide.createdAt).toLocaleDateString()}</p>
                          <p className="flex items-center justify-end gap-1 mt-1">
                            {guide.isEmailVerified
                              ? <><CheckCircle className="w-3.5 h-3.5 text-green-500" /> Email verified</>
                              : <><XCircle className="w-3.5 h-3.5 text-red-400" /> Email not verified</>}
                          </p>
                        </div>
                      </div>

                      {guide.phone && <p className="text-sm text-gray-600 mb-3">📞 {guide.phone}</p>}

                      {/* Documents */}
                      {guide.guideDocuments?.length > 0 ? (
                        <div className="bg-gray-50 rounded-xl p-4 mb-4">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                            Submitted Documents ({guide.guideDocuments.length})
                          </p>
                          <div className="space-y-2">
                            {guide.guideDocuments.map((docStr, i) => {
                              try {
                                const doc = JSON.parse(docStr);
                                return (
                                  <div key={i} className="flex items-center justify-between bg-white rounded-lg p-3 border border-gray-100">
                                    <div>
                                      <p className="text-sm font-medium text-gray-900 capitalize">
                                        {doc.type === 'idProof' ? 'ID Proof' : doc.type}
                                      </p>
                                      {doc.number && <p className="text-xs text-gray-500">No: {doc.number}</p>}
                                      <p className="text-xs text-gray-400">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                                    </div>
                                    <a href="#" onClick={e => { e.preventDefault();window.open(doc.url.startsWith('http') ? doc.url : `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://gotoguide-backend.onrender.com'}${doc.url}`, '_blank'); }}
                                      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors">
                                      <Eye className="w-3.5 h-3.5" /> View
                                    </a>
                                  </div>
                                );
                              } catch {
                                return <p key={i} className="text-sm text-gray-600">{docStr}</p>;
                              }
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-sm text-amber-800">
                          ⚠ No documents submitted yet
                        </div>
                      )}

                      <div className="flex gap-3">
                        <button onClick={() => handleApproveGuide(guide.id)}
                          disabled={!guide.guideDocuments?.length}
                          className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white py-2.5 rounded-xl font-semibold transition-colors text-sm">
                          <CheckCircle className="w-4 h-4" /> Approve
                        </button>
                        <button onClick={() => handleRejectGuide(guide.id)}
                          className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-semibold transition-colors text-sm">
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                        <button onClick={() => setSelectedUserId(guide.id)}
                          className="flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold transition-colors text-sm">
                          <Eye className="w-4 h-4" /> Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════ TOURS ══════════════════ */}
          {activeTab === 'tours' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Pending Tour Approvals</h2>
                {pendingTours.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-semibold">
                    {pendingTours.length} pending
                  </span>
                )}
              </div>

              {pendingTours.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-200" />
                  <p className="font-medium text-gray-500">No pending tour approvals</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingTours.map(tour => (
                    <div key={tour.id} className="border border-gray-100 rounded-xl p-5 hover:border-orange-200 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 mb-1">{tour.title}</h3>
                          <p className="text-sm text-gray-500 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-500" /> {tour.destination}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">{formatUSD(tour.price)}</p>
                          <p className="text-xs text-gray-400">per person</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 mb-4 text-sm">
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="font-semibold text-gray-900">{tour.duration}d</p>
                          <p className="text-xs text-gray-400">Duration</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="font-semibold text-gray-900">{tour.maxGroupSize}</p>
                          <p className="text-xs text-gray-400">Max group</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="font-semibold text-gray-900 capitalize">{tour.difficulty?.toLowerCase()}</p>
                          <p className="text-xs text-gray-400">Difficulty</p>
                        </div>
                      </div>

                      <p className="text-sm text-gray-600 line-clamp-2 mb-4">{tour.description}</p>

                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4 bg-gray-50 rounded-lg p-3">
                        <div className="w-7 h-7 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-orange-600 font-bold text-xs">{tour.guide?.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <span>By <strong className="text-gray-800">{tour.guide?.name}</strong> · {tour.guide?.email}</span>
                      </div>

                      <div className="flex gap-3">
                        <button onClick={() => handleApproveTour(tour.id)}
                          className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-semibold transition-colors text-sm">
                          <CheckCircle className="w-4 h-4" /> Approve
                        </button>
                        <button onClick={() => handleRejectTour(tour.id)}
                          className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-semibold transition-colors text-sm">
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════ USERS ══════════════════ */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              {/* Filters */}
              <div className="flex flex-wrap gap-3 mb-6">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    value={userSearch} onChange={e => { setUserSearch(e.target.value); setUserPage(1); }}
                    placeholder="Search by name or email…"
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>

                <select value={userRoleFilter} onChange={e => { setUserRoleFilter(e.target.value); setUserPage(1); }}
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none">
                  <option value="">All Roles</option>
                  <option value="TOURIST">Tourists</option>
                  <option value="GUIDE">Guides</option>
                  <option value="ADMIN">Admins</option>
                </select>

                <button onClick={() => { setUserSuspendedFilter(!userSuspendedFilter); setUserPage(1); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors border ${
                    userSuspendedFilter ? 'bg-red-600 text-white border-red-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}>
                  <Ban className="w-4 h-4" /> Suspended only
                </button>

                <button onClick={fetchUsers}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors">
                  <RefreshCw className="w-4 h-4" /> Refresh
                </button>
              </div>

              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">{userTotal} user(s) found</p>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <button onClick={() => setUserPage(p => Math.max(1, p - 1))} disabled={userPage === 1}
                    className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                  <span>Page {userPage} of {Math.ceil(userTotal / 20) || 1}</span>
                  <button onClick={() => setUserPage(p => p + 1)} disabled={userPage >= Math.ceil(userTotal / 20)}
                    className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>

              {usersLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        {['User', 'Role', 'Status', 'Activity', 'Joined', 'Actions'].map(h => (
                          <th key={h} className="text-left px-3 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                {u.profileImage
                                  ? <img src={u.profileImage} alt={u.name} className="w-full h-full object-cover" />
                                  : <span className="text-orange-600 font-bold text-xs">{u.name?.[0]?.toUpperCase()}</span>}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">{u.name}</p>
                                <p className="text-xs text-gray-400">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3"><RoleBadge role={u.role} /></td>
                          <td className="px-3 py-3">
                            {u.isSuspended
                              ? <span className="text-xs bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full">Suspended</span>
                              : u.isEmailVerified
                              ? <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">Active</span>
                              : <span className="text-xs bg-yellow-100 text-yellow-700 font-semibold px-2 py-0.5 rounded-full">Unverified</span>}
                          </td>
                          <td className="px-3 py-3 text-gray-500 text-xs">
                            {u.role === 'TOURIST'
                              ? `${u._count?.touristBookings || 0} bookings`
                              : `${u._count?.guideTours || 0} tours`}
                          </td>
                          <td className="px-3 py-3 text-gray-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => setSelectedUserId(u.id)}
                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors" title="View details">
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {u.isSuspended ? (
                                <button onClick={() => handleUnsuspend(u)}
                                  className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-600 transition-colors" title="Reinstate">
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button onClick={() => handleSuspend(u)}
                                  disabled={u.role === 'ADMIN' || u.id === user.id}
                                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition-colors disabled:opacity-30"
                                  title={u.id === user.id ? 'Cannot suspend yourself' : 'Suspend'}>
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {users.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p>No users found</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════ REVENUE shortcut ══════════════════ */}
          {activeTab === 'revenue' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
              <DollarSign className="w-16 h-16 text-orange-200 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Revenue & Withdrawals</h3>
              <p className="text-gray-500 mb-6">Full revenue management is on a dedicated page</p>
              <button onClick={() => navigate('/admin/revenue')}
                className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors">
                <ChevronRight className="w-5 h-5" /> Go to Revenue Dashboard
              </button>
            </div>
          )}

        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUserId && (
        <UserDetailModal
          userId={selectedUserId}
          currentUserId={user.id}
          onClose={() => setSelectedUserId(null)}
          onSuspend={(u) => { setSelectedUserId(null); handleSuspend(u); }}
          onUnsuspend={(u) => { setSelectedUserId(null); handleUnsuspend(u); }}
        />
      )}
    </Layout>
  );
};

export default AdminDashboard;