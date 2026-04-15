import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar, Users, MessageCircle, Phone, Mail, ArrowLeft,
  XCircle, CheckCircle, Clock, AlertTriangle
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD, DualPrice } from '../utils/currency.jsx';

const GuideBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/guide-bookings');
      setBookings(response.data.data.bookings);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (booking) => {
    const total = parseFloat(booking.totalAmount);
    const fine = (total * 0.10).toFixed(2);
    const hasPaid = booking.paymentStatus === 'SUCCEEDED';
    const refundMsg = hasPaid
      ? `Tourist receives full refund of $${total.toFixed(2)}`
      : 'No payment was made, so no refund applies';
    const msg = `${refundMsg}\nA $${fine} (10%) fine will be applied to your earnings.`;

    const reason = prompt('Reason for cancellation:\n\n' + msg);
    if (!reason) return;
    if (!confirm('Cancel this booking?\n\n' + msg)) return;

    setCancellingId(booking.id);
    try {
      const response = await axios.post(`/api/bookings/${booking.id}/cancel`, { reason });
      toast.success(response.data.message);
      fetchBookings();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  const canCancel = (booking) =>
    ['CONFIRMED', 'PENDING'].includes(booking.status) &&
    new Date(booking.startDate) > new Date();

  const getStatusBadge = (booking) => {
    const cfg = {
      CONFIRMED: { bg: 'bg-green-100 text-green-700',  Icon: CheckCircle, label: booking.paymentStatus === 'SUCCEEDED' ? '✓ Paid' : 'Confirmed' },
      PENDING:   { bg: 'bg-yellow-100 text-yellow-700', Icon: Clock,       label: 'Pending payment' },
      COMPLETED: { bg: 'bg-blue-100 text-blue-700',    Icon: CheckCircle, label: 'Completed' },
      CANCELLED: { bg: 'bg-red-100 text-red-700',      Icon: XCircle,     label: 'Cancelled' },
    };
    const c = cfg[booking.status] || cfg.PENDING;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${c.bg}`}>
        <c.Icon className="w-3.5 h-3.5" />
        {c.label}
      </span>
    );
  };

  const FILTER_TABS = [
    { value: 'all',       label: 'All',      count: bookings.length },
    { value: 'confirmed', label: 'Confirmed', count: bookings.filter(b => b.status === 'CONFIRMED').length },
    { value: 'completed', label: 'Completed', count: bookings.filter(b => b.status === 'COMPLETED').length },
    { value: 'cancelled', label: 'Cancelled', count: bookings.filter(b => b.status === 'CANCELLED').length },
  ];

  const filteredBookings = bookings.filter(b =>
    filter === 'all' ? true : b.status.toLowerCase() === filter
  );
  const totalPages = Math.ceil(filteredBookings.length / PAGE_SIZE);
  const pagedBookings = filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
        <div className="max-w-5xl mx-auto px-4">

          <button onClick={() => navigate('/guide/dashboard')}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6 font-medium">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back to Dashboard
          </button>

          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Tour Bookings</h1>
            <p className="text-sm text-gray-500">{bookings.length} total</p>
          </div>

          {/* Policy notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              <span className="font-semibold">Cancellation policy:</span> Cancelling a confirmed booking gives the tourist a full refund and applies a 10% fine to your earnings.
            </p>
          </div>

          {/* Filter tabs */}
          <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2 flex-wrap">
            {FILTER_TABS.map(tab => (
              <button key={tab.value} onClick={() => { setFilter(tab.value); setPage(1); }}
                className={`flex-1 min-w-[80px] px-4 py-2.5 rounded-lg font-semibold transition-colors text-sm ${
                  filter === tab.value ? 'bg-orange-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}>
                {tab.label}
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs ${
                  filter === tab.value ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
                }`}>{tab.count}</span>
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <Calendar className="w-20 h-20 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">No bookings</h3>
              <p className="text-gray-600">Bookings will appear here once tourists book your tours.</p>
            </div>
          ) : (
            <>
              <div className="space-y-6">
                {pagedBookings.map(booking => (
                <div key={booking.id} className="bg-white rounded-2xl shadow-lg p-6">

                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-1">{booking.tour.title}</h3>
                      <p className="text-xs text-gray-400 font-mono">Ref: {booking.bookingReference}</p>
                    </div>
                    {getStatusBadge(booking)}
                  </div>

                  {/* Dates + people */}
                  <div className="grid md:grid-cols-2 gap-4 mb-4 text-sm text-gray-700">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-2 text-blue-600 flex-shrink-0" />
                      {new Date(booking.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' – '}
                      {new Date(booking.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-2 text-purple-600" />
                      {booking.numberOfPeople} person(s) · {formatUSD(booking.pricePerPerson)} / person
                    </div>
                  </div>

                  {/* Tourist */}
                  <div className="bg-gray-50 rounded-xl p-4 mb-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Tourist</p>
                    <p className="font-semibold text-gray-900 mb-1">{booking.tourist.name}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <div className="flex items-center"><Mail className="w-4 h-4 mr-1.5" />{booking.tourist.email}</div>
                      {booking.tourist.phone && (
                        <div className="flex items-center"><Phone className="w-4 h-4 mr-1.5" />{booking.tourist.phone}</div>
                      )}
                    </div>
                  </div>

                  {/* Special requests */}
                  {booking.specialRequests && (
                    <div className="bg-blue-50 rounded-xl p-4 mb-4">
                      <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Special Requests</p>
                      <p className="text-sm text-blue-800">{booking.specialRequests}</p>
                    </div>
                  )}

                  {/* Cancellation details */}
                  {booking.status === 'CANCELLED' && booking.cancellationReason && (
                    <div className="bg-red-50 rounded-xl p-4 mb-4">
                      <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">Cancellation Reason</p>
                      <p className="text-sm text-red-800">{booking.cancellationReason}</p>
                      {booking.refundAmount > 0 && (
                        <p className="text-sm font-medium text-red-700 mt-1">
                          Refunded to tourist: {formatUSD(booking.refundAmount)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Earnings + actions */}
                  <div className="flex justify-between items-center border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Your earnings</p>
                      <p className="text-2xl font-bold text-green-600">
                        <DualPrice usd={booking.guideEarnings} />
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Total: {formatUSD(booking.totalAmount)} · Fee: {formatUSD(booking.platformFee)}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => navigate(`/messages/${booking.tourist.id}`)}
                        className="flex items-center bg-orange-100 hover:bg-orange-200 text-orange-700 px-4 py-2 rounded-lg font-semibold transition-colors text-sm">
                        <MessageCircle className="w-4 h-4 mr-1.5" /> Message
                      </button>

                      {canCancel(booking) && (
                        <button
                          onClick={() => handleCancelBooking(booking)}
                          disabled={cancellingId === booking.id}
                          className="flex items-center bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-lg font-semibold transition-colors text-sm disabled:opacity-50">
                          <XCircle className="w-4 h-4 mr-1.5" />
                          {cancellingId === booking.id ? 'Cancelling…' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-4 py-2 rounded-lg border font-semibold text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors">
                    ← Prev
                  </button>
                  <span className="text-sm text-gray-600 font-medium">
                    Page {page} of {totalPages} · {filteredBookings.length} bookings
                  </span>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="px-4 py-2 rounded-lg border font-semibold text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors">
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default GuideBookings;