import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, TrendingUp, CreditCard, Check,
  Clock, XCircle, ArrowLeft, Wallet
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD } from '../utils/currency';

const GuideEarnings = () => {
  const navigate = useNavigate();
  const [earnings, setEarnings] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [bookingPage, setBookingPage] = useState(1);
  const [withdrawalPage, setWithdrawalPage] = useState(1);
  const PAGE_SIZE = 8;

  const [withdrawalForm, setWithdrawalForm] = useState({
    amount: '',
    withdrawalMethod: 'bank',
    accountName: '', accountNumber: '', bankName: '', swiftCode: '',
    paypalEmail: '',
    khaltiId: '', khaltiAccountName: ''
  });

  const setForm = (key, val) => setWithdrawalForm(f => ({ ...f, [key]: val }));

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [earningsRes, bookingsRes, withdrawalsRes] = await Promise.all([
        axios.get('/api/withdrawals/earnings'),
        axios.get('/api/bookings/guide-bookings'),
        axios.get('/api/withdrawals/my-requests')
      ]);

      const earningsData = earningsRes.data.data;
      const allBookings  = bookingsRes.data.data.bookings || [];
      const allWithdrawals = withdrawalsRes.data.data.withdrawals || [];

      const paidBookings = allBookings.filter(b =>
        ['CONFIRMED', 'COMPLETED'].includes(b.status) &&
        (b.paymentStatus === 'SUCCEEDED' || parseFloat(b.guideEarnings || 0) > 0)
      );

      const computedTotal = paidBookings.reduce(
        (sum, b) => sum + parseFloat(b.guideEarnings || 0), 0
      );
      const totalWithdrawn = earningsData.totalWithdrawn || 0;
      const totalFines     = earningsData.totalFines     || 0;
      const fineRecords    = earningsData.fineRecords    || [];

      const mergedEarnings = {
        totalEarnings:    computedTotal > 0 ? computedTotal : (earningsData.totalEarnings || 0),
        totalWithdrawn,
        totalFines,
        fineRecords,
        availableBalance: Math.max(0, computedTotal - totalWithdrawn - totalFines),
        bookings:         paidBookings.length
      };

      setEarnings(mergedEarnings);
      setBookings(paidBookings);
      setWithdrawals(allWithdrawals);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load earnings data');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawalRequest = async (e) => {
    e.preventDefault();
    const amount = parseFloat(withdrawalForm.amount);

    if (!amount || amount <= 0) { toast.error('Please enter a valid amount'); return; }
    if (amount > (earnings?.availableBalance || 0)) { toast.error('Insufficient balance'); return; }

    try {
      const res = await axios.post('/api/withdrawals/request', { ...withdrawalForm, amount });
      toast.success(res.data.message);
      setShowWithdrawModal(false);
      setWithdrawalForm({ amount: '', withdrawalMethod: 'bank', accountName: '', accountNumber: '', bankName: '', swiftCode: '', paypalEmail: '', khaltiId: '', khaltiAccountName: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit request');
    }
  };

  const StatusBadge = ({ status }) => {
    const cfg = {
      PENDING:   { bg: 'bg-yellow-100', text: 'text-yellow-700', Icon: Clock,   label: 'Pending'   },
      APPROVED:  { bg: 'bg-blue-100',   text: 'text-blue-700',   Icon: Check,   label: 'Approved'  },
      COMPLETED: { bg: 'bg-green-100',  text: 'text-green-700',  Icon: Check,   label: 'Completed' },
      REJECTED:  { bg: 'bg-red-100',    text: 'text-red-700',    Icon: XCircle, label: 'Rejected'  },
    }[status] || { bg: 'bg-gray-100', text: 'text-gray-600', Icon: Clock, label: status };
    const { bg, text, Icon, label } = cfg;
    return (
      <span className={`inline-flex items-center gap-1 ${bg} ${text} px-3 py-1 rounded-full text-xs font-semibold`}>
        <Icon className="w-3 h-3" />{label}
      </span>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
          <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  // Pagination computed values
  const totalBPages = Math.ceil(bookings.length / PAGE_SIZE);
  const pagedBookings = bookings.slice((bookingPage - 1) * PAGE_SIZE, bookingPage * PAGE_SIZE);
  const totalWPages = Math.ceil(withdrawals.length / PAGE_SIZE);
  const pagedWithdrawals = withdrawals.slice((withdrawalPage - 1) * PAGE_SIZE, withdrawalPage * PAGE_SIZE);

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-7xl mx-auto px-4">

          <button onClick={() => navigate('/guide/dashboard')}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6 font-medium">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold text-gray-900 mb-8">Earnings & Withdrawals</h1>

          {/* ── Summary Cards ── */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            {[
              {
                icon: DollarSign, bg: 'bg-green-100', color: 'text-green-600',
                value: formatUSD(earnings?.totalEarnings || 0),
                label: 'Total Earnings',
                sub: `From ${earnings?.bookings || 0} paid booking(s)`
              },
              {
                icon: TrendingUp, bg: 'bg-blue-100', color: 'text-blue-600',
                value: formatUSD(earnings?.availableBalance || 0),
                label: 'Available Balance',
                sub: 'Ready to withdraw'
              },
              {
                icon: CreditCard, bg: 'bg-purple-100', color: 'text-purple-600',
                value: formatUSD(earnings?.totalWithdrawn || 0),
                label: 'Total Withdrawn',
                sub: `${withdrawals.filter(w => w.status === 'COMPLETED').length} completed withdrawal(s)`
              },
              {
                icon: XCircle, bg: 'bg-red-100', color: 'text-red-600',
                value: formatUSD(earnings?.totalFines || 0),
                label: 'Cancellation Fines',
                sub: `${earnings?.fineRecords?.length || 0} fine(s) applied`
              }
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

          {/* ── Withdraw CTA ── */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">Request Withdrawal</h2>
                <p className="text-gray-500 text-sm">
                  Withdraw to your bank account. Processing takes 3–5 business days.
                </p>
              </div>
              <button
                onClick={() => setShowWithdrawModal(true)}
                disabled={!earnings || (earnings.availableBalance || 0) <= 0}
                className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-semibold transition-colors"
              >
                <Wallet className="w-4 h-4" /> Withdraw Funds
              </button>
            </div>
          </div>

          {/* ── Earnings History ── */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Earnings History</h2>

            {bookings.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <DollarSign className="w-14 h-14 mx-auto mb-3 opacity-20" />
                <p className="font-medium text-gray-500">No earnings yet</p>
                <p className="text-sm mt-1">Completed paid tours will appear here</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 rounded-xl">
                      <tr>
                        {['Date', 'Tour', 'Tourist', 'Total Amount', 'Your Earnings', 'Status'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {pagedBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-orange-50/40 transition-colors">
                          <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                            {new Date(b.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 max-w-[180px]">
                            <span className="truncate block">{b.tour?.title || '—'}</span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{b.tourist?.name || '—'}</td>
                          <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                            {formatUSD(b.totalAmount || 0)}
                          </td>
                          <td className="px-4 py-3 text-sm font-bold text-green-600">
                            {formatUSD(b.guideEarnings || 0)}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                              b.paymentStatus === 'SUCCEEDED'
                                ? 'bg-green-100 text-green-700'
                                : b.status === 'CONFIRMED'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}>
                              {b.paymentStatus === 'SUCCEEDED'
                                ? '✓ Paid'
                                : b.status === 'CONFIRMED'
                                ? '● Confirmed'
                                : b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50">
                      <tr>
                        <td colSpan={3} className="px-4 py-3 text-sm font-bold text-gray-700">Total</td>
                        <td className="px-4 py-3 text-sm font-bold text-gray-900">
                          {formatUSD(bookings.reduce((s, b) => s + parseFloat(b.totalAmount || 0), 0))}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-green-600">
                          {formatUSD(bookings.reduce((s, b) => s + parseFloat(b.guideEarnings || 0), 0))}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {totalBPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-4">
                    <button onClick={() => setBookingPage(p => Math.max(1, p - 1))} disabled={bookingPage === 1}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">← Prev</button>
                    <span className="text-sm text-gray-500">Page {bookingPage} of {totalBPages} · {bookings.length} bookings</span>
                    <button onClick={() => setBookingPage(p => Math.min(totalBPages, p + 1))} disabled={bookingPage === totalBPages}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">Next →</button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Cancellation Fines ── */}
          {earnings?.fineRecords?.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Cancellation Fines</h2>
                  <p className="text-sm text-gray-500">Deducted from your available balance</p>
                </div>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm text-red-800">
                When you cancel a confirmed booking, a 10% fine is applied to your earnings. Total fines: <span className="font-bold">{formatUSD(earnings.totalFines)}</span>
              </div>

              <div className="space-y-3">
                {earnings.fineRecords.map((fine) => (
                  <div key={fine.id} className="flex justify-between items-center p-4 border border-red-100 rounded-xl bg-red-50">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">Booking cancellation fine</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Booking ref: {fine.booking?.id?.slice(0, 8)}...
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(fine.createdAt || Date.now()).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-red-600">- {formatUSD(Math.abs(fine.amount))}</p>
                      <p className="text-xs text-red-500">10% cancellation fee</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Withdrawal History ── */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Withdrawal History</h2>

            {withdrawals.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <CreditCard className="w-14 h-14 mx-auto mb-3 opacity-20" />
                <p className="font-medium text-gray-500">No withdrawal requests yet</p>
                <p className="text-sm mt-1">Your requests will appear here after submission</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {pagedWithdrawals.map((w) => {
                    const methodLabel = w.withdrawalMethod === 'paypal' ? '🔵 PayPal'
                      : w.withdrawalMethod === 'khalti' ? '🟣 Khalti' : '🏦 Bank Transfer';
                    const rate = earnings?.exchangeRate || 135;
                    const amountNpr = Math.round(parseFloat(w.amount) * rate);

                    return (
                      <div key={w.id} className="border border-gray-100 rounded-xl p-5 hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div>
                            <p className="text-xl font-bold text-gray-900">{formatUSD(w.amount)}</p>
                            <p className="text-sm text-gray-500">≈ Rs. {amountNpr.toLocaleString()} NPR</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Requested: {new Date(w.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <StatusBadge status={w.status} />
                            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                              {methodLabel}
                            </span>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-sm bg-gray-50 rounded-lg p-3">
                          {w.withdrawalMethod === 'paypal' ? (
                            <div className="col-span-2">
                              <span className="text-gray-500 block text-xs mb-0.5">PayPal Email</span>
                              <span className="font-medium text-gray-900">{w.paypalEmail}</span>
                              {w.paypalPayoutId && (
                                <p className="text-xs text-blue-600 mt-1">Payout ID: {w.paypalPayoutId}</p>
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
                            <p className="text-sm text-red-700">
                              <span className="font-semibold">Rejection reason: </span>{w.rejectionReason}
                            </p>
                          </div>
                        )}
                        {(w.status === 'COMPLETED' || w.status === 'APPROVED') && w.reviewedAt && (
                          <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded-lg">
                            <p className="text-sm text-green-700">
                              ✓ {w.withdrawalMethod === 'paypal' ? 'PayPal payout initiated' : 'Approved'} on {new Date(w.reviewedAt).toLocaleDateString()}
                              {w.paypalPayoutId && ` · Payout ID: ${w.paypalPayoutId}`}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {totalWPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-4">
                    <button onClick={() => setWithdrawalPage(p => Math.max(1, p - 1))} disabled={withdrawalPage === 1}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">← Prev</button>
                    <span className="text-sm text-gray-500">Page {withdrawalPage} of {totalWPages} · {withdrawals.length} withdrawals</span>
                    <button onClick={() => setWithdrawalPage(p => Math.min(totalWPages, p + 1))} disabled={withdrawalPage === totalWPages}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">Next →</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── Withdrawal Modal ── */}
        {showWithdrawModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Request Withdrawal</h2>
              <p className="text-sm text-gray-500 mb-6">
                Available: <span className="font-bold text-green-600">{formatUSD(earnings?.availableBalance || 0)}</span>
                {earnings?.exchangeRate && (
                  <span className="text-gray-400 ml-1">
                    (Rs. {Math.round((earnings.availableBalance || 0) * earnings.exchangeRate).toLocaleString()})
                  </span>
                )}
              </p>

              <div className="space-y-4">
                {/* Amount */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Amount (USD) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                    <input type="number" step="0.01" min="1" max={earnings?.availableBalance || 0}
                      value={withdrawalForm.amount}
                      onChange={e => setForm('amount', e.target.value)}
                      className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                      placeholder="0.00" required />
                  </div>
                  {withdrawalForm.amount && earnings?.exchangeRate && (
                    <p className="text-xs text-gray-500 mt-1">
                      ≈ Rs. {Math.round(parseFloat(withdrawalForm.amount || 0) * earnings.exchangeRate).toLocaleString()} NPR
                    </p>
                  )}
                </div>

                {/* Method selector */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Withdrawal Method *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'bank',   label: '🏦 Bank',   sub: '3–5 days' },
                      { value: 'paypal', label: '🔵 PayPal', sub: 'Instant (sandbox)' },
                      { value: 'khalti', label: '🟣 Khalti', sub: '1–2 days' },
                    ].map(m => (
                      <button type="button" key={m.value}
                        onClick={() => setForm('withdrawalMethod', m.value)}
                        className={`p-3 rounded-xl border-2 text-center transition-all ${
                          withdrawalForm.withdrawalMethod === m.value
                            ? 'border-orange-500 bg-orange-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}>
                        <div className="font-semibold text-sm text-gray-900">{m.label}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{m.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bank fields */}
                {withdrawalForm.withdrawalMethod === 'bank' && (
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
                        <input type="text" value={withdrawalForm[key]} placeholder={placeholder}
                          onChange={e => setForm(key, e.target.value)}
                          required={!label.includes('optional')}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm" />
                      </div>
                    ))}
                    <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-800">
                      ℹ️ Bank transfers are reviewed by admin and typically arrive within 3–5 business days.
                    </div>
                  </div>
                )}

                {/* PayPal fields */}
                {withdrawalForm.withdrawalMethod === 'paypal' && (
                  <div className="space-y-3 bg-blue-50 rounded-xl p-4">
                    <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">PayPal Details</p>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">PayPal Email Address *</label>
                      <input type="email" value={withdrawalForm.paypalEmail}
                        placeholder="your-paypal@email.com"
                        onChange={e => setForm('paypalEmail', e.target.value)}
                        required
                        className="w-full px-3 py-2.5 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                    </div>
                    <div className="bg-blue-100 rounded-lg p-3 text-xs text-blue-900">
                      🔵 PayPal payouts are processed automatically via the PayPal Payouts API. In sandbox mode, funds arrive instantly to your sandbox account.
                    </div>
                  </div>
                )}

                {/* Khalti fields */}
                {withdrawalForm.withdrawalMethod === 'khalti' && (
                  <div className="space-y-3 bg-purple-50 rounded-xl p-4">
                    <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Khalti Details</p>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Khalti Registered Mobile *</label>
                      <input type="text" value={withdrawalForm.khaltiId}
                        placeholder="98XXXXXXXX"
                        onChange={e => setForm('khaltiId', e.target.value)}
                        required
                        className="w-full px-3 py-2.5 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Account Holder Name *</label>
                      <input type="text" value={withdrawalForm.khaltiAccountName}
                        placeholder="Name on Khalti account"
                        onChange={e => setForm('khaltiAccountName', e.target.value)}
                        required
                        className="w-full px-3 py-2.5 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm" />
                    </div>
                    <div className="bg-purple-100 rounded-lg p-3 text-xs text-purple-900">
                      🟣 Khalti does not yet support automated payouts. Your request will be reviewed by admin and transferred to your Khalti wallet within 1–2 business days.
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowWithdrawModal(false)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition-colors">
                    Cancel
                  </button>
                  <button onClick={handleWithdrawalRequest}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-semibold transition-colors">
                    {withdrawalForm.withdrawalMethod === 'paypal' ? '🔵 Send via PayPal' :
                     withdrawalForm.withdrawalMethod === 'khalti' ? '🟣 Submit Khalti Request' :
                     '🏦 Submit Bank Request'}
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

export default GuideEarnings;