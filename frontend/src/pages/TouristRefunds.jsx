import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, RefreshCw, CreditCard, Check,
  Clock, XCircle, ArrowLeft, Wallet, AlertCircle,
  ChevronDown, ChevronUp, Trash2, ChevronLeft, ChevronRight
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD } from '../utils/currency.jsx';

const StatusBadge = ({ status }) => {
  const cfg = {
    PENDING:    { bg: 'bg-yellow-100', text: 'text-yellow-700', Icon: Clock,      label: 'Pending'     },
    PROCESSING: { bg: 'bg-blue-100',   text: 'text-blue-700',   Icon: RefreshCw,  label: 'Processing'  },
    COMPLETED:  { bg: 'bg-green-100',  text: 'text-green-700',  Icon: Check,      label: 'Completed'   },
    APPROVED:   { bg: 'bg-green-100',  text: 'text-green-700',  Icon: Check,      label: 'Initiated ✓' },
    REJECTED:   { bg: 'bg-red-100',    text: 'text-red-700',    Icon: XCircle,    label: 'Rejected'    },
  }[status] || { bg: 'bg-gray-100', text: 'text-gray-600', Icon: Clock, label: status };
  const { bg, text, Icon, label } = cfg;
  return (
    <span className={`inline-flex items-center gap-1 ${bg} ${text} px-3 py-1 rounded-full text-xs font-semibold`}>
      <Icon className="w-3 h-3" />{label}
    </span>
  );
};

const RefundStatusBadge = ({ refundStatus, paymentStatus }) => {
  if (paymentStatus === 'REFUNDED')           return <StatusBadge status="COMPLETED" />;
  if (paymentStatus === 'PARTIALLY_REFUNDED') return <StatusBadge status="PROCESSING" />;
  if (refundStatus)                           return <StatusBadge status={refundStatus} />;
  return <StatusBadge status="PENDING" />;
};

const Pagination = ({ page, totalPages, count, label, onChange }) => {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <div className="flex items-center justify-between mt-6 px-1">
      <span className="text-sm text-gray-400">{count} {label}</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(Math.max(1, page - 1))} disabled={page === 1}
          className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>
        {pages.map(p => (
          <button key={p} onClick={() => onChange(p)}
            className={`w-8 h-8 rounded-lg text-sm font-semibold transition-colors ${
              p === page ? 'bg-blue-600 text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {p}
          </button>
        ))}
        <button onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page === totalPages}
          className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
};

const TouristRefunds = () => {
  const navigate = useNavigate();
  const [refunds,     setRefunds]     = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [summary,     setSummary]     = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [showModal,   setShowModal]   = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [deletingId,  setDeletingId]  = useState(null);
  const [expandedId,  setExpandedId]  = useState(null);
  const [page,        setPage]        = useState(1);
  const [wPage,       setWPage]       = useState(1);
  const PAGE_SIZE = 5;

  const [form, setForm] = useState({
    bookingId: '', amount: '', withdrawalMethod: 'paypal',
    paypalEmail: '', bankName: '', accountName: '',
    accountNumber: '', swiftCode: '', khaltiId: '', khaltiAccountName: '',
  });
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, withdrawalsRes] = await Promise.all([
        axios.get('/api/bookings/my-bookings'),
        axios.get('/api/withdrawals/my-refund-requests'),
      ]);
      const allBookings    = bookingsRes.data.data.bookings || [];
      const allWithdrawals = withdrawalsRes.data.data.withdrawals || [];
      const refundableBookings = allBookings.filter(
        b => b.status === 'CANCELLED' && parseFloat(b.refundAmount || 0) > 0
      );
      const totalWithdrawn = allWithdrawals
        .filter(w => ['APPROVED', 'COMPLETED'].includes(w.status))
        .reduce((sum, w) => sum + parseFloat(w.amount), 0);
      const totalRefunded = refundableBookings.reduce(
        (sum, b) => sum + parseFloat(b.refundAmount || 0), 0
      );
      setSummary({
        totalRefunded, totalWithdrawn,
        availableBalance: Math.max(0, totalRefunded - totalWithdrawn),
        refundCount: refundableBookings.length,
      });
      setRefunds(refundableBookings);
      setWithdrawals(allWithdrawals);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load refund data');
    } finally { setLoading(false); }
  };

  const openWithdrawModal = (booking = null) => {
    setForm({
      bookingId: booking?.id || '', amount: booking ? parseFloat(booking.refundAmount || 0).toFixed(2) : '',
      withdrawalMethod: 'paypal', paypalEmail: '', bankName: '',
      accountName: '', accountNumber: '', swiftCode: '', khaltiId: '', khaltiAccountName: '',
    });
    setShowModal(true);
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    if (amount > (summary?.availableBalance || 0)) { toast.error('Exceeds available refund balance'); return; }
    setSubmitting(true);
    try {
      const res = await axios.post('/api/withdrawals/tourist-refund-request', { ...form, amount });
      // Show server's actual message — it says "initiated" when PayPal succeeded, not generic text
      const serverMsg  = res.data?.message || 'Withdrawal request submitted!';
      const isInitiated = res.data?.data?.withdrawal?.status === 'APPROVED';
      if (isInitiated) {
        toast.success('💸 ' + serverMsg, { duration: 5000 });
      } else {
        toast(serverMsg, { icon: '📋', duration: 5000 });
      }
      setShowModal(false);
      fetchData();
      setWPage(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Cancel this withdrawal request? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await axios.delete('/api/withdrawals/tourist-refund-request/' + id);
      toast.success('Withdrawal request cancelled');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel request');
    } finally { setDeletingId(null); }
  };

  if (loading) return (
    <Layout>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </Layout>
  );

  const totalPages  = Math.ceil(refunds.length / PAGE_SIZE);
  const pagedRefunds = refunds.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalWPages = Math.ceil(withdrawals.length / PAGE_SIZE);
  const pagedWDs    = withdrawals.slice((wPage - 1) * PAGE_SIZE, wPage * PAGE_SIZE);

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8">
        <div className="max-w-7xl mx-auto px-4">

          <button onClick={() => navigate('/tourist/bookings')}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-6 font-medium">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back to Bookings
          </button>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Refunds</h1>
          <p className="text-gray-500 mb-8">Track refunds from cancelled bookings and withdraw to your account.</p>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {[
              { icon: DollarSign, bg: 'bg-green-100',  color: 'text-green-600',
                value: formatUSD(summary?.totalRefunded    || 0), label: 'Total Refunded',
                sub: 'From ' + (summary?.refundCount || 0) + ' cancelled booking(s)' },
              { icon: Wallet,     bg: 'bg-blue-100',   color: 'text-blue-600',
                value: formatUSD(summary?.availableBalance || 0), label: 'Available to Withdraw',
                sub: 'Ready to transfer out' },
              { icon: CreditCard, bg: 'bg-purple-100', color: 'text-purple-600',
                value: formatUSD(summary?.totalWithdrawn   || 0), label: 'Total Withdrawn',
                sub: withdrawals.filter(w => ['APPROVED','COMPLETED'].includes(w.status)).length + ' completed request(s)' },
            ].map(({ icon: Icon, bg, color, value, label, sub }) => (
              <div key={label} className="bg-white rounded-xl shadow-lg p-6">
                <div className={`w-12 h-12 ${bg} rounded-lg flex items-center justify-center mb-4`}>
                  <Icon className={`w-6 h-6 ${color}`} />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
                <div className="text-sm text-gray-600">{label}</div>
                <div className="text-xs text-gray-400 mt-1">{sub}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">Withdraw Refund</h2>
                <p className="text-gray-500 text-sm">Transfer your refunded amount to PayPal, bank, or Khalti.</p>
              </div>
              <button onClick={() => openWithdrawModal()} disabled={!summary || summary.availableBalance <= 0}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-semibold transition-colors">
                <Wallet className="w-4 h-4" /> Withdraw Refund
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Refund History</h2>
            {refunds.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <RefreshCw className="w-14 h-14 mx-auto mb-3 opacity-20" />
                <p className="font-medium text-gray-500">No refunds yet</p>
                <p className="text-sm mt-1">Refunds from cancelled bookings will appear here</p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {pagedRefunds.map((b) => {
                    const isExpanded = expandedId === b.id;
                    const refundAmt  = parseFloat(b.refundAmount || 0);
                    const totalAmt   = parseFloat(b.totalAmount  || 0);
                    const pct        = totalAmt > 0 ? Math.round((refundAmt / totalAmt) * 100) : 0;
                    return (
                      <div key={b.id} className="border border-gray-200 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                          onClick={() => setExpandedId(isExpanded ? null : b.id)}>
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                              <DollarSign className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{b.tour?.title || 'Tour'}</p>
                              <p className="text-sm text-gray-500 mt-0.5">
                                Cancelled · {b.cancelledAt
                                  ? new Date(b.cancelledAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
                                  : new Date(b.updatedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">{pct}% refund of {formatUSD(totalAmt)} paid</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-xl font-bold text-green-600">{formatUSD(refundAmt)}</p>
                              <RefundStatusBadge refundStatus={b.refundStatus} paymentStatus={b.paymentStatus} />
                            </div>
                            <button className="text-gray-400 hover:text-gray-600">
                              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                        {isExpanded && (
                          <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4 text-sm">
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Booking Reference</p>
                                <p className="font-mono text-gray-800 text-xs">{b.bookingReference}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Tour Dates</p>
                                <p className="text-gray-800">{new Date(b.startDate).toLocaleDateString()} → {new Date(b.endDate).toLocaleDateString()}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Amount Paid</p>
                                <p className="font-semibold text-gray-900">{formatUSD(b.totalAmount)}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Refund Amount</p>
                                <p className="font-bold text-green-600">{formatUSD(refundAmt)}</p>
                              </div>
                              {b.cancellationReason && (
                                <div className="sm:col-span-2">
                                  <p className="text-xs text-gray-500 mb-0.5">Cancellation Reason</p>
                                  <p className="text-gray-700">{b.cancellationReason}</p>
                                </div>
                              )}
                            </div>
                            {b.paymentStatus === 'REFUNDED' && (
                              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
                                ✓ Refund processed. PayPal refunds may take 1–3 business days to appear.
                              </div>
                            )}
                            {b.paymentStatus === 'PARTIALLY_REFUNDED' && (
                              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                                ⚠️ Partial refund ({pct}%) applied per cancellation policy.
                              </div>
                            )}
                            <button onClick={() => openWithdrawModal(b)}
                              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors">
                              <Wallet className="w-4 h-4" /> Withdraw This Refund
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <Pagination page={page} totalPages={totalPages} count={refunds.length} label="refunds" onChange={setPage} />
              </>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Withdrawal Requests</h2>
              {withdrawals.length > 0 && (
                <span className="text-sm text-gray-400 bg-gray-100 px-3 py-1 rounded-full font-medium">
                  {withdrawals.length} total
                </span>
              )}
            </div>

            {withdrawals.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <CreditCard className="w-14 h-14 mx-auto mb-3 opacity-20" />
                <p className="font-medium text-gray-500">No withdrawal requests yet</p>
                <p className="text-sm mt-1">Requests you submit will appear here</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {pagedWDs.map((w) => {
                    const methodLabel = w.withdrawalMethod === 'paypal' ? '🔵 PayPal'
                      : w.withdrawalMethod === 'khalti' ? '🟣 Khalti' : '🏦 Bank Transfer';
                    const isDeleting  = deletingId === w.id;
                    const canDelete   = w.status === 'PENDING';
                    return (
                      <div key={w.id} className="border border-gray-100 rounded-xl p-5 hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div>
                            <p className="text-xl font-bold text-gray-900">{formatUSD(w.amount)}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Requested: {new Date(w.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-2">
                              <StatusBadge status={w.status} />
                              {canDelete && (
                                <button onClick={() => handleDelete(w.id)} disabled={isDeleting}
                                  title="Cancel this request"
                                  className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50">
                                  {isDeleting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                </button>
                              )}
                            </div>
                            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">{methodLabel}</span>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-sm bg-gray-50 rounded-lg p-3">
                          {w.withdrawalMethod === 'paypal' ? (
                            <div className="col-span-2">
                              <span className="text-gray-500 block text-xs mb-0.5">PayPal Email</span>
                              <span className="font-medium text-gray-900">{w.paypalEmail}</span>
                              {w.paypalPayoutId && (
                                <p className="text-xs text-blue-600 mt-1 font-mono">Payout ID: {w.paypalPayoutId}</p>
                              )}
                            </div>
                          ) : w.withdrawalMethod === 'khalti' ? (
                            <>
                              <div>
                                <span className="text-gray-500 block text-xs mb-0.5">Khalti Mobile</span>
                                <span className="font-medium text-gray-900">{w.khaltiId}</span>
                              </div>
                              <div>
                                <span className="text-gray-500 block text-xs mb-0.5">Account Name</span>
                                <span className="font-medium text-gray-900">{w.accountName}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div>
                                <span className="text-gray-500 block text-xs mb-0.5">Bank</span>
                                <span className="font-medium text-gray-900">{w.bankName}</span>
                              </div>
                              <div>
                                <span className="text-gray-500 block text-xs mb-0.5">Account</span>
                                <span className="font-medium text-gray-900">****{w.accountNumber?.slice(-4)}</span>
                              </div>
                              <div>
                                <span className="text-gray-500 block text-xs mb-0.5">Account Name</span>
                                <span className="font-medium text-gray-900">{w.accountName}</span>
                              </div>
                              {w.swiftCode && (
                                <div>
                                  <span className="text-gray-500 block text-xs mb-0.5">SWIFT</span>
                                  <span className="font-medium text-gray-900">{w.swiftCode}</span>
                                </div>
                              )}
                            </>
                          )}
                        </div>

                        {w.status === 'REJECTED' && w.rejectionReason && (
                          <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                            <p className="text-sm text-red-700"><span className="font-semibold">Rejection reason: </span>{w.rejectionReason}</p>
                          </div>
                        )}
                        {(w.status === 'COMPLETED' || w.status === 'APPROVED') && w.reviewedAt && (
                          <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded-lg">
                            <p className="text-sm text-green-700 font-medium">
                              💸 {w.withdrawalMethod === 'paypal' ? 'PayPal payout initiated' : 'Approved'} on {new Date(w.reviewedAt).toLocaleDateString()}
                              {w.paypalPayoutId && <span className="block text-xs text-green-600 font-mono mt-1">Batch ID: {w.paypalPayoutId}</span>}
                            </p>
                          </div>
                        )}
                        {w.status === 'PENDING' && (
                          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                            <p className="text-xs text-yellow-700">
                              {w.withdrawalMethod === 'paypal'
                                ? '⏳ PayPal payout is being processed. If it stays pending, it may have been rejected by PayPal — you can cancel and retry.'
                                : '⏳ Under review. Admin will process within 3–5 business days.'}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <Pagination page={wPage} totalPages={totalWPages} count={withdrawals.length} label="requests" onChange={setWPage} />
              </>
            )}
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Withdraw Refund</h2>
              <p className="text-sm text-gray-500 mb-6">
                Available: <span className="font-bold text-green-600">{formatUSD(summary?.availableBalance || 0)}</span>
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Amount (USD) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                    <input type="number" step="0.01" min="1" max={summary?.availableBalance || 0}
                      value={form.amount} onChange={e => setF('amount', e.target.value)}
                      className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="0.00" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Withdrawal Method *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'paypal', label: '🔵 PayPal', sub: 'Instant'  },
                      { value: 'bank',   label: '🏦 Bank',   sub: '3–5 days' },
                      { value: 'khalti', label: '🟣 Khalti', sub: '1–2 days' },
                    ].map(m => (
                      <button type="button" key={m.value} onClick={() => setF('withdrawalMethod', m.value)}
                        className={`p-3 rounded-xl border-2 text-center transition-all ${
                          form.withdrawalMethod === m.value ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                        }`}>
                        <div className="font-semibold text-sm text-gray-900">{m.label}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{m.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
                {form.withdrawalMethod === 'paypal' && (
                  <div className="space-y-3 bg-blue-50 rounded-xl p-4">
                    <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">PayPal Details</p>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">PayPal Email Address *</label>
                      <input type="email" value={form.paypalEmail} placeholder="your-paypal@email.com"
                        onChange={e => setF('paypalEmail', e.target.value)} required
                        className="w-full px-3 py-2.5 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                    </div>
                    <div className="bg-blue-100 rounded-lg p-3 text-xs text-blue-900">
                      🔵 PayPal payouts are processed automatically and arrive within minutes in sandbox mode.
                    </div>
                  </div>
                )}
                {form.withdrawalMethod === 'bank' && (
                  <div className="space-y-3 bg-gray-50 rounded-xl p-4">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Bank Details</p>
                    {[
                      { key: 'accountName',   label: 'Account Holder Name *', placeholder: 'Full name on account' },
                      { key: 'accountNumber', label: 'Account Number *',       placeholder: '1234567890' },
                      { key: 'bankName',      label: 'Bank Name *',            placeholder: 'e.g. Nepal Bank Ltd' },
                      { key: 'swiftCode',     label: 'SWIFT Code (optional)',  placeholder: 'NBLTNPKA' },
                    ].map(({ key, label, placeholder }) => (
                      <div key={key}>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                        <input type="text" value={form[key]} placeholder={placeholder}
                          onChange={e => setF(key, e.target.value)} required={!label.includes('optional')}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                      </div>
                    ))}
                  </div>
                )}
                {form.withdrawalMethod === 'khalti' && (
                  <div className="space-y-3 bg-purple-50 rounded-xl p-4">
                    <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Khalti Details</p>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Khalti Mobile Number *</label>
                      <input type="text" value={form.khaltiId} placeholder="98XXXXXXXX"
                        onChange={e => setF('khaltiId', e.target.value)} required
                        className="w-full px-3 py-2.5 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Account Holder Name *</label>
                      <input type="text" value={form.khaltiAccountName} placeholder="Name on Khalti account"
                        onChange={e => setF('khaltiAccountName', e.target.value)} required
                        className="w-full px-3 py-2.5 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm" />
                    </div>
                    <div className="bg-purple-100 rounded-lg p-3 text-xs text-purple-900">
                      🟣 Khalti refunds are processed manually by admin within 1–2 business days.
                    </div>
                  </div>
                )}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                  <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
                  Make sure your payment details are correct. Incorrect details may delay your refund.
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} disabled={submitting}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition-colors disabled:opacity-50">
                    Cancel
                  </button>
                  <button onClick={handleWithdraw} disabled={submitting}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2">
                    {submitting
                      ? <><RefreshCw className="w-4 h-4 animate-spin" /> Processing...</>
                      : form.withdrawalMethod === 'paypal' ? '🔵 Withdraw via PayPal'
                      : form.withdrawalMethod === 'khalti' ? '🟣 Submit Khalti Request'
                      : '🏦 Submit Bank Request'
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default TouristRefunds;