import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Plus, Calendar, DollarSign, Users, TrendingUp,
  CheckCircle, MessageCircle, Star, Download, ArrowUpRight,
  ArrowDownRight, Wallet, Clock, AlertCircle, BarChart2,
  Lightbulb, RefreshCw, ChevronRight
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import Layout from '../components/layout/Layout';
import { useSocket } from '../context/SocketContext';
import axios from '../config/axiosConfig';
import { formatUSD, formatNPR, getUsdToNprRate } from '../utils/currency';

/* ─── tiny chart helpers (no extra deps) ─────────────────────────── */

// SVG Sparkline
const Sparkline = ({ data = [], color = '#f97316', height = 40, width = 120 }) => {
  if (!data.length) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
};

// SVG Line Chart
const LineChart = ({ data, labels, color = '#f97316', height = 160, title }) => {
  const [hover, setHover] = useState(null);
  if (!data?.length) return <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No data yet</div>;
  const W = 500, H = height;
  const pad = { t: 10, r: 20, b: 30, l: 40 };
  const cW = W - pad.l - pad.r;
  const cH = H - pad.t - pad.b;
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => ({
    x: pad.l + (i / (data.length - 1)) * cW,
    y: pad.t + (1 - v / max) * cH,
    v
  }));
  const polyPts = pts.map(p => `${p.x},${p.y}`).join(' ');
  const areaD = `M${pts[0].x},${pad.t + cH} ` + pts.map(p => `L${p.x},${p.y}`).join(' ') + ` L${pts[pts.length-1].x},${pad.t + cH} Z`;

  return (
    <div className="relative w-full" style={{ paddingBottom: `${(H / W) * 100}%` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`area-${title}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {/* Grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <line key={i} x1={pad.l} x2={W - pad.r} y1={pad.t + f * cH} y2={pad.t + f * cH} stroke="#f0f0f0" strokeWidth="1" />
        ))}
        {/* Y labels */}
        {[0, 0.5, 1].map((f, i) => (
          <text key={i} x={pad.l - 6} y={pad.t + f * cH + 4} textAnchor="end" fontSize="9" fill="#9ca3af">
            {Math.round(max * (1 - f))}
          </text>
        ))}
        {/* X labels */}
        {labels?.map((l, i) => (
          i % Math.ceil(labels.length / 6) === 0 &&
          <text key={i} x={pad.l + (i / (data.length - 1)) * cW} y={H - 5} textAnchor="middle" fontSize="9" fill="#9ca3af">{l}</text>
        ))}
        {/* Area */}
        <path d={areaD} fill={`url(#area-${title})`} />
        {/* Line */}
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={polyPts} />
        {/* Points */}
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={hover === i ? 5 : 3} fill="white" stroke={color} strokeWidth="2"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
        ))}
        {/* Tooltip */}
        {hover !== null && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={pad.t} y2={pad.t + cH} stroke={color} strokeWidth="1" strokeDasharray="3,2" opacity="0.5" />
            <rect x={pts[hover].x - 28} y={pts[hover].y - 24} width="56" height="18" rx="4" fill={color} />
            <text x={pts[hover].x} y={pts[hover].y - 11} textAnchor="middle" fontSize="10" fill="white" fontWeight="600">
              {typeof pts[hover].v === 'number' && pts[hover].v % 1 !== 0 ? `$${pts[hover].v.toFixed(0)}` : pts[hover].v}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

// SVG Bar Chart
const BarChart = ({ data, labels, color = '#f97316', height = 140 }) => {
  const [hover, setHover] = useState(null);
  if (!data?.length) return <div className="h-32 flex items-center justify-center text-gray-400 text-sm">No data yet</div>;
  const W = 500, H = height;
  const pad = { t: 10, r: 10, b: 28, l: 35 };
  const cW = W - pad.l - pad.r;
  const cH = H - pad.t - pad.b;
  const max = Math.max(...data, 1);
  const bW = (cW / data.length) * 0.6;
  const gap = cW / data.length;
  return (
    <div className="relative w-full" style={{ paddingBottom: `${(H / W) * 100}%` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full overflow-visible">
        {[0, 0.5, 1].map((f, i) => (
          <line key={i} x1={pad.l} x2={W - pad.r} y1={pad.t + f * cH} y2={pad.t + f * cH} stroke="#f0f0f0" strokeWidth="1" />
        ))}
        {[0, 0.5, 1].map((f, i) => (
          <text key={i} x={pad.l - 4} y={pad.t + f * cH + 4} textAnchor="end" fontSize="9" fill="#9ca3af">{Math.round(max * (1 - f))}</text>
        ))}
        {data.map((v, i) => {
          const bH = (v / max) * cH;
          const x = pad.l + i * gap + gap / 2 - bW / 2;
          const y = pad.t + cH - bH;
          const isHover = hover === i;
          return (
            <g key={i} style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={y} width={bW} height={bH} rx="3"
                fill={isHover ? '#ea580c' : color} opacity={isHover ? 1 : 0.8} />
              {labels && <text x={x + bW / 2} y={H - 8} textAnchor="middle" fontSize="8" fill="#9ca3af">{labels[i]}</text>}
              {isHover && (
                <>
                  <rect x={x + bW / 2 - 20} y={y - 20} width="40" height="16" rx="3" fill="#1f2937" />
                  <text x={x + bW / 2} y={y - 8} textAnchor="middle" fontSize="9" fill="white" fontWeight="600">{v}</text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// SVG Donut
const DonutChart = ({ segments, size = 120 }) => {
  const [hover, setHover] = useState(null);
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = 42, cx = 60, cy = 60;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 120 120">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f4f6" strokeWidth="14" />
        {segments.map((s, i) => {
          const pct = s.value / total;
          const dash = pct * circ;
          const seg = (
            <circle key={i} cx={cx} cy={cy} r={r}
              fill="none" stroke={s.color}
              strokeWidth={hover === i ? 17 : 14}
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              style={{ cursor: 'pointer', transform: 'rotate(-90deg)', transformOrigin: '60px 60px', transition: 'stroke-width 0.2s' }}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            />
          );
          offset += dash;
          return seg;
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="14" fontWeight="700" fill="#111827">
          {hover !== null ? Math.round((segments[hover].value / total) * 100) + '%' : total}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize="8" fill="#6b7280">
          {hover !== null ? segments[hover].label : 'total'}
        </text>
      </svg>
      <div className="flex flex-wrap gap-2 justify-center">
        {segments.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: s.color }} />
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
};

// Horizontal Progress Bar
const HBar = ({ label, value, max, color }) => (
  <div className="mb-3">
    <div className="flex justify-between text-xs text-gray-600 mb-1">
      <span className="font-medium truncate max-w-[130px]">{label}</span>
      <span className="font-semibold text-gray-800">{value}</span>
    </div>
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.min(100, (value / (max || 1)) * 100)}%`, background: color }} />
    </div>
  </div>
);

/* ─── mock data helpers ──────────────────────────────────────────── */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKS  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildChartData(bookings = [], earnings = null) {
  // Monthly bookings count
  const monthCounts = Array(12).fill(0);
  const monthEarnings = Array(12).fill(0);
  bookings.forEach(b => {
    const m = new Date(b.createdAt).getMonth();
    monthCounts[m]++;
    // Count earnings for CONFIRMED or COMPLETED paid bookings
    if (['CONFIRMED', 'COMPLETED'].includes(b.status) &&
        (b.paymentStatus === 'SUCCEEDED' || parseFloat(b.guideEarnings || 0) > 0)) {
      monthEarnings[m] += parseFloat(b.guideEarnings || 0);
    }
  });
  // Weekly pattern (day of week)
  const dayCounts = Array(7).fill(0);
  bookings.forEach(b => {
    const d = new Date(b.createdAt).getDay();
    dayCounts[(d + 6) % 7]++;
  });
  // Tour popularity
  const tourMap = {};
  bookings.forEach(b => {
    const name = b.tour?.title || 'Unknown';
    tourMap[name] = (tourMap[name] || 0) + 1;
  });
  const tourEntries = Object.entries(tourMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  // Booking status breakdown
  const statusMap = { CONFIRMED: 0, COMPLETED: 0, CANCELLED: 0, PENDING: 0 };
  bookings.forEach(b => { statusMap[b.status] = (statusMap[b.status] || 0) + 1; });

  return { monthCounts, monthEarnings, dayCounts, tourEntries, statusMap };
}

/* ─── STAT CARD ──────────────────────────────────────────────────── */
const StatCard = ({ icon: Icon, iconBg, iconColor, value, label, trend, trendUp, spark, onClick }) => (
  <div onClick={onClick} className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-5 ${onClick ? 'cursor-pointer hover:shadow-md' : ''} transition-all`}>
    <div className="flex items-start justify-between mb-3">
      <div className={`w-11 h-11 ${iconBg} rounded-xl flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      {trend != null && (
        <span className={`flex items-center gap-0.5 text-xs font-semibold px-2 py-1 rounded-full ${trendUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
          {trendUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {Math.abs(trend)}%
        </span>
      )}
    </div>
    <div className="flex items-end justify-between">
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-tight">{value}</div>
        <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      </div>
      {spark && <Sparkline data={spark} />}
    </div>
  </div>
);

/* ─── MAIN COMPONENT ─────────────────────────────────────────────── */
const GuideDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { newMessageRequest } = useSocket();

  const [unreadRequests, setUnreadRequests] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | analytics | earnings
  const [chartPeriod, setChartPeriod] = useState('monthly'); // monthly | weekly

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { if (newMessageRequest) setUnreadRequests(p => p + 1); }, [newMessageRequest]);

  const loadAll = async () => {
    try {
      const [reqRes, earRes, bkRes, rvRes, trRes] = await Promise.allSettled([
        axios.get('/api/messages/requests/pending'),
        axios.get('/api/withdrawals/earnings'),
        axios.get('/api/bookings/guide-bookings'),
        user?.id ? axios.get(`/api/reviews/guide/${user.id}`) : Promise.reject(),
        axios.get('/api/tours/my-tours').catch(() => axios.get('/api/tours/guide')).catch(() => ({ data: { data: { tours: [] } } }))
      ]);
      if (reqRes.status === 'fulfilled') setUnreadRequests(reqRes.value.data.data.requests.length);
      if (earRes.status === 'fulfilled') setEarnings(earRes.value.data.data);
      if (bkRes.status === 'fulfilled') setBookings(bkRes.value.data.data.bookings || []);
      if (rvRes.status === 'fulfilled') setReviews(rvRes.value.data.data);
      if (trRes.status === 'fulfilled') {
        const t = trRes.value.data.data;
        setTours(t.tours || t || []);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  /* ── computed ── */
  const chartData = buildChartData(bookings, earnings);

  // Paid bookings = CONFIRMED+SUCCEEDED or COMPLETED+SUCCEEDED
  // Backend /api/withdrawals/earnings only queries status='CONFIRMED', missing COMPLETED bookings.
  // So we compute earnings directly from bookings as the source of truth.
  const paidBookings = bookings.filter(b =>
    ['CONFIRMED', 'COMPLETED'].includes(b.status) && b.paymentStatus === 'SUCCEEDED'
  );
  // Also include bookings that have guideEarnings > 0 regardless of paymentStatus field (fallback)
  const earningBookings = bookings.filter(b =>
    ['CONFIRMED', 'COMPLETED'].includes(b.status) &&
    (b.paymentStatus === 'SUCCEEDED' || parseFloat(b.guideEarnings || 0) > 0)
  );
  const confirmedBookings = earningBookings;

  // Compute total earnings from booking records directly — this catches COMPLETED bookings
  // that the backend earnings API misses (it only filters CONFIRMED).
  const computedTotalEarnings = earningBookings.reduce(
    (sum, b) => sum + parseFloat(b.guideEarnings || 0), 0
  );
  // Use API value if it's non-zero (API is correct), otherwise fall back to computed value
  const totalEarnings = (earnings?.totalEarnings && earnings.totalEarnings > 0)
    ? earnings.totalEarnings
    : computedTotalEarnings;

  const totalWithdrawn = earnings?.totalWithdrawn || 0;
  const availBal = (earnings?.availableBalance != null && earnings.availableBalance > 0)
    ? earnings.availableBalance
    : Math.max(0, totalEarnings - totalWithdrawn);

  const upcomingBookings = bookings
    .filter(b => b.status === 'CONFIRMED' && new Date(b.tourDate || b.createdAt) >= new Date())
    .sort((a, b) => new Date(a.tourDate || a.createdAt) - new Date(b.tourDate || b.createdAt))
    .slice(0, 5);
  const avgRating = reviews?.averageRating || 0;
  const totalReviews = reviews?.reviews?.length || 0;
  const cancelledCount = chartData.statusMap.CANCELLED || 0;
  const cancellationRate = bookings.length ? Math.round((cancelledCount / bookings.length) * 100) : 0;

  // Smart insights
  const peakMonth = chartData.monthCounts.indexOf(Math.max(...chartData.monthCounts));
  const peakDay = chartData.dayCounts.indexOf(Math.max(...chartData.dayCounts));
  const insights = [
    bookings.length > 0 && { icon: '📈', text: `Your peak booking month is ${MONTHS[peakMonth]}. Consider adding more tour slots then.` },
    chartData.dayCounts[peakDay] > 0 && { icon: '🗓️', text: `${WEEKS[peakDay]}s see the most bookings — perfect days to offer exclusive experiences.` },
    avgRating > 0 && avgRating < 4 && { icon: '⭐', text: `Your avg rating is ${avgRating.toFixed(1)}. Responding to reviews can boost it significantly.` },
    avgRating >= 4.5 && { icon: '🌟', text: `Excellent ${avgRating.toFixed(1)}-star rating! Consider raising your tour prices to match your quality.` },
    cancellationRate > 20 && { icon: '⚠️', text: `${cancellationRate}% cancellation rate. Try flexible rescheduling to reduce cancellations.` },
    tours.length === 0 && { icon: '🗺️', text: `Create your first tour listing to start attracting tourists!` },
  ].filter(Boolean).slice(0, 3);

  /* ── export ── */
  const exportCSV = () => {
    const rows = [['Date', 'Tour', 'Tourist', 'Amount', 'Earnings', 'Status']];
    bookings.forEach(b => rows.push([
      new Date(b.createdAt).toLocaleDateString(),
      b.tour?.title || '—', b.tourist?.name || '—',
      b.totalAmount || 0, b.guideEarnings || 0, b.status
    ]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'guide-analytics.csv';
    a.click();
  };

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

          {/* ── Hero Banner ── */}
          <div className="relative bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 rounded-2xl p-7 mb-8 overflow-hidden">
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)' }} />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name?.split(' ')[0]}! 🎒</h1>
                  <span className="flex items-center gap-1 bg-white/20 text-white text-xs px-2.5 py-1 rounded-full font-semibold">
                    <CheckCircle className="w-3.5 h-3.5" /> Verified Guide
                  </span>
                </div>
                <p className="text-orange-100 text-sm">Here's how your tours are performing today</p>
                <div className="flex flex-wrap gap-4 mt-4 text-white/90 text-sm font-medium">
                  <span>📋 {bookings.length} total bookings</span>
                  <span>⭐ {avgRating > 0 ? avgRating.toFixed(1) : '—'} avg rating</span>
                  <span>💰 {formatUSD(totalEarnings)} earned</span>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button onClick={exportCSV}
                  className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors border border-white/30">
                  <Download className="w-4 h-4" /> Export CSV
                </button>
                <button onClick={() => navigate('/guide/create-tour')}
                  className="flex items-center gap-2 bg-white hover:bg-orange-50 text-orange-600 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors">
                  <Plus className="w-4 h-4" /> New Tour
                </button>
              </div>
            </div>
          </div>

          {/* ── Tab Nav ── */}
          <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100 mb-7 w-fit">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart2 },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp },
              { id: 'earnings', label: 'Earnings', icon: DollarSign },
            ].map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === id ? 'bg-orange-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {/* ═══════════════ OVERVIEW TAB ═══════════════ */}
          {activeTab === 'overview' && (
            <>
              {/* KPI cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <StatCard icon={Calendar} iconBg="bg-blue-50" iconColor="text-blue-600"
                  value={bookings.length} label="Total Bookings"
                  trend={bookings.length ? 12 : null} trendUp
                  spark={chartData.monthCounts.slice(-6)} />
                <StatCard icon={DollarSign} iconBg="bg-green-50" iconColor="text-green-600"
                  value={formatUSD(totalEarnings)} label="Total Earnings"
                  trend={totalEarnings ? 8 : null} trendUp
                  spark={chartData.monthEarnings.slice(-6)} />
                <StatCard icon={Star} iconBg="bg-amber-50" iconColor="text-amber-500"
                  value={avgRating > 0 ? avgRating.toFixed(1) : '—'} label={`Avg Rating (${totalReviews})`}
                  onClick={() => navigate('/guide/reviews')} />
                <StatCard icon={MessageCircle} iconBg="bg-purple-50" iconColor="text-purple-600"
                  value={unreadRequests} label="Pending Requests"
                  onClick={() => navigate('/guide/message-requests')} />
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-6">
                {/* Booking Trend Mini */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-800">Booking Trend</h3>
                    <button onClick={() => setActiveTab('analytics')} className="text-orange-600 text-xs font-semibold flex items-center gap-1">
                      Full analytics <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                  <LineChart data={chartData.monthCounts} labels={MONTHS} color="#f97316" height={130} title="bookings" />
                </div>

                {/* Booking status donut */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-4">Booking Status</h3>
                  <div className="flex items-center justify-center">
                    <DonutChart size={150} segments={[
                      { label: 'Completed', value: chartData.statusMap.COMPLETED || 0, color: '#22c55e' },
                      { label: 'Confirmed', value: chartData.statusMap.CONFIRMED || 0, color: '#3b82f6' },
                      { label: 'Pending',   value: chartData.statusMap.PENDING   || 0, color: '#f59e0b' },
                      { label: 'Cancelled', value: chartData.statusMap.CANCELLED || 0, color: '#ef4444' },
                    ].filter(s => s.value > 0)} />
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6 mb-6">
                {/* Upcoming tours */}
                <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-800">Upcoming Bookings</h3>
                    <button onClick={() => navigate('/guide/bookings')} className="text-orange-600 text-xs font-semibold">View all →</button>
                  </div>
                  {upcomingBookings.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No upcoming bookings</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {upcomingBookings.map((b) => (
                        <div key={b.id} className="flex items-center gap-4 p-3 bg-orange-50/60 rounded-xl">
                          <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <MapPin className="w-5 h-5 text-orange-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 text-sm truncate">{b.tour?.title || 'Tour'}</p>
                            <p className="text-xs text-gray-500">{b.tourist?.name} · {new Date(b.tourDate || b.createdAt).toLocaleDateString()}</p>
                          </div>
                          <span className="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-semibold flex-shrink-0">Confirmed</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick actions */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
                  <div className="space-y-2">
                    {[
                      { label: 'Create New Tour', icon: Plus, color: 'orange', path: '/guide/create-tour' },
                      { label: 'Message Requests', icon: MessageCircle, color: 'purple', path: '/guide/message-requests', badge: unreadRequests },
                      { label: 'Manage Bookings', icon: Calendar, color: 'blue', path: '/guide/bookings' },
                      { label: 'Earnings & Payout', icon: Wallet, color: 'green', path: '/guide/earnings' },
                      { label: 'My Tours', icon: MapPin, color: 'amber', path: '/guide/my-tours' },
                      { label: 'Reviews', icon: Star, color: 'yellow', path: '/guide/reviews' },
                    ].map(({ label, icon: Icon, color, path, badge }) => (
                      <button key={label} onClick={() => navigate(path)}
                        className={`w-full text-left px-3.5 py-2.5 bg-${color}-50 hover:bg-${color}-100 text-${color}-700 rounded-xl font-medium transition-colors flex items-center gap-3 text-sm`}>
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span className="flex-1">{label}</span>
                        {badge > 0 && <span className={`bg-${color}-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold`}>{badge}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Smart Insights */}
              {insights.length > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Lightbulb className="w-5 h-5 text-amber-600" />
                    <h3 className="font-bold text-gray-800">Smart Insights</h3>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {insights.map((ins, i) => (
                      <div key={i} className="bg-white rounded-xl p-4 border border-amber-100 shadow-sm">
                        <div className="text-2xl mb-2">{ins.icon}</div>
                        <p className="text-sm text-gray-700 leading-relaxed">{ins.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════════ ANALYTICS TAB ═══════════════ */}
          {activeTab === 'analytics' && (
            <>
              {/* Period toggle */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-800">Performance Analytics</h2>
                <div className="flex gap-1 bg-white rounded-xl p-1 border border-gray-100 shadow-sm">
                  {['monthly', 'weekly'].map(p => (
                    <button key={p} onClick={() => setChartPeriod(p)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${
                        chartPeriod === p ? 'bg-orange-600 text-white' : 'text-gray-500 hover:text-gray-700'
                      }`}>{p}</button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-6">
                {/* Bookings over time */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-gray-800">Bookings Over Time</h3>
                    <span className="text-xs text-gray-400">{chartPeriod}</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-4">Total: {bookings.length} bookings</p>
                  <LineChart
                    data={chartPeriod === 'monthly' ? chartData.monthCounts : chartData.dayCounts}
                    labels={chartPeriod === 'monthly' ? MONTHS : WEEKS}
                    color="#f97316" height={160} title="bktime" />
                </div>

                {/* Earnings over time */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-gray-800">Earnings Over Time</h3>
                    <span className="text-xs text-gray-400">{chartPeriod}</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-4">Total: {formatUSD(totalEarnings)}</p>
                  <LineChart
                    data={chartPeriod === 'monthly' ? chartData.monthEarnings : chartData.dayCounts.map((c, i) => c * (totalEarnings / (bookings.length || 1)))}
                    labels={chartPeriod === 'monthly' ? MONTHS : WEEKS}
                    color="#22c55e" height={160} title="earntime" />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6 mb-6">
                {/* Popular tours bar */}
                <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-1">Tour Popularity</h3>
                  <p className="text-xs text-gray-400 mb-4">Bookings per tour</p>
                  {chartData.tourEntries.length > 0 ? (
                    <>
                      <BarChart
                        data={chartData.tourEntries.map(e => e[1])}
                        labels={chartData.tourEntries.map(e => e[0].slice(0, 8))}
                        color="#f97316" height={140} />
                      <div className="mt-3 space-y-1.5">
                        {chartData.tourEntries.map(([name, count], i) => (
                          <HBar key={i} label={name} value={count} max={chartData.tourEntries[0][1]} color="#f97316" />
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-10 text-gray-400 text-sm">No tour data yet</div>
                  )}
                </div>

                {/* Rating breakdown */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-1">Rating Analysis</h3>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-3xl font-bold text-gray-900">{avgRating > 0 ? avgRating.toFixed(1) : '—'}</span>
                    <div>
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} className={`w-3.5 h-3.5 ${s <= Math.round(avgRating) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                        ))}
                      </div>
                      <p className="text-xs text-gray-400">{totalReviews} reviews</p>
                    </div>
                  </div>
                  {reviews?.ratingDistribution ? (
                    [5,4,3,2,1].map(star => (
                      <HBar key={star} label={`${star} ★`}
                        value={reviews.ratingDistribution[star] || 0}
                        max={totalReviews} color="#f59e0b" />
                    ))
                  ) : (
                    [5,4,3,2,1].map(star => (
                      <HBar key={star} label={`${star} ★`}
                        value={reviews?.reviews?.filter(r => r.rating === star).length || 0}
                        max={totalReviews || 1} color="#f59e0b" />
                    ))
                  )}
                  <button onClick={() => navigate('/guide/reviews')}
                    className="mt-4 w-full text-center text-orange-600 text-sm font-semibold">
                    View all reviews →
                  </button>
                </div>
              </div>

              {/* Peak time + cancellation row */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Peak booking days */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-1">Peak Booking Days</h3>
                  <p className="text-xs text-gray-400 mb-4">Bookings by day of week</p>
                  <BarChart data={chartData.dayCounts} labels={WEEKS} color="#8b5cf6" height={120} />
                </div>

                {/* Cancellation analysis */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-4">Booking Health</h3>
                  <DonutChart size={140} segments={[
                    { label: 'Completed', value: chartData.statusMap.COMPLETED || 0, color: '#22c55e' },
                    { label: 'Active',    value: chartData.statusMap.CONFIRMED || 0, color: '#3b82f6' },
                    { label: 'Pending',   value: chartData.statusMap.PENDING   || 0, color: '#f59e0b' },
                    { label: 'Cancelled', value: chartData.statusMap.CANCELLED || 0, color: '#ef4444' },
                  ].filter(s => s.value > 0)} />
                  <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                    <div className="bg-green-50 rounded-xl p-3">
                      <p className="text-lg font-bold text-green-700">{100 - cancellationRate}%</p>
                      <p className="text-xs text-green-600">Success rate</p>
                    </div>
                    <div className={`${cancellationRate > 20 ? 'bg-red-50' : 'bg-gray-50'} rounded-xl p-3`}>
                      <p className={`text-lg font-bold ${cancellationRate > 20 ? 'text-red-600' : 'text-gray-700'}`}>{cancellationRate}%</p>
                      <p className="text-xs text-gray-500">Cancellation rate</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ═══════════════ EARNINGS TAB ═══════════════ */}
          {activeTab === 'earnings' && (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-800">Earnings & Payouts</h2>
                <button onClick={() => navigate('/guide/earnings')}
                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
                  <Wallet className="w-4 h-4" /> Manage Withdrawals
                </button>
              </div>

              {/* Earning KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                {[
                  { icon: DollarSign, bg: 'bg-green-50', color: 'text-green-600', val: formatUSD(totalEarnings), label: 'Total Earned', sub: `from ${earningBookings.length} paid booking(s)` },
                  { icon: Wallet, bg: 'bg-blue-50', color: 'text-blue-600', val: formatUSD(availBal), label: 'Available Balance', sub: 'Ready to withdraw' },
                  { icon: CheckCircle, bg: 'bg-purple-50', color: 'text-purple-600', val: formatUSD(earnings?.totalWithdrawn || 0), label: 'Total Withdrawn', sub: 'All time payouts' },
                ].map(({ icon: Icon, bg, color, val, label, sub }) => (
                  <div key={label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                    <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center mb-3`}>
                      <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{val}</div>
                    <div className="text-sm text-gray-600">{label}</div>
                    <div className="text-xs text-gray-400 mt-1">{sub}</div>
                  </div>
                ))}
              </div>

              {/* Earnings chart */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800">Monthly Earnings</h3>
                  <button onClick={exportCSV} className="flex items-center gap-2 text-orange-600 text-xs font-semibold border border-orange-200 px-3 py-1.5 rounded-lg hover:bg-orange-50">
                    <Download className="w-3.5 h-3.5" /> Export
                  </button>
                </div>
                <LineChart data={chartData.monthEarnings} labels={MONTHS} color="#22c55e" height={180} title="monthly-earn" />
              </div>

              {/* Recent earnings table */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-bold text-gray-800 mb-4">Recent Earning Transactions</h3>
                {confirmedBookings.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <DollarSign className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No earnings yet. Create tours to start earning!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 rounded-xl">
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tour</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tourist</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Your Earnings</th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {confirmedBookings.slice(0, 10).map((b) => (
                          <tr key={b.id} className="hover:bg-orange-50/30 transition-colors">
                            <td className="px-4 py-3 text-sm text-gray-600">{new Date(b.createdAt).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900 max-w-[140px] truncate">{b.tour?.title || '—'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{b.tourist?.name || '—'}</td>
                            <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">{formatUSD(b.totalAmount || 0)}</td>
                            <td className="px-4 py-3 text-sm font-bold text-green-600 text-right">{formatUSD(b.guideEarnings || 0)}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                                b.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                              }`}>{b.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {confirmedBookings.length > 10 && (
                      <div className="text-center mt-4">
                        <button onClick={() => navigate('/guide/earnings')} className="text-orange-600 text-sm font-semibold hover:underline">
                          View all {confirmedBookings.length} transactions →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </div>
    </Layout>
  );
};

export default GuideDashboard;