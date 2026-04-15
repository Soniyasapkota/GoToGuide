import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, TrendingUp, Calendar, Users, Check, XCircle,
  ArrowLeft, Download, Wallet, Send, Clock, ChevronDown, ChevronUp
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD } from '../utils/currency';

const FALLBACK_RATE = 135;

const StatusBadge = ({ status }) => {
  const map = {
    PENDING:  'bg-yellow-100 text-yellow-700',
    APPROVED: 'bg-green-100  text-green-700',
    COMPLETED:'bg-blue-100   text-blue-700',
    REJECTED: 'bg-red-100    text-red-700',
  };
  return (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${map[status] || 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
};

const methodLabel = (method) =>
  method === 'paypal' ? '🔵 PayPal' : method === 'khalti' ? '🟣 Khalti' : '🏦 Bank';

const AdminRevenue = () => {
  const navigate = useNavigate();

  const [revenueData,    setRevenueData]    = useState(null);
  const [withdrawals,    setWithdrawals]    = useState([]);
  const [balance,        setBalance]        = useState(null);
  const [myWithdrawals,  setMyWithdrawals]  = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [activeTab,        setActiveTab]         = useState('revenue');
  const [showWithdrawForm, setShowWithdrawForm]  = useState(false);
  const [submitting,       setSubmitting]        = useState(false);
  const [revPage,          setRevPage]          = useState(1);
  const [wdPage,           setWdPage]           = useState(1);
  const [myWdPage,         setMyWdPage]         = useState(1);
  const PAGE_SIZE = 8;

  const [form, setForm] = useState({
    amount: '',
    withdrawalMethod: 'paypal',
    paypalEmail: '',
    accountName: '', accountNumber: '', bankName: '', swiftCode: '',
  });
  const setF = (key, val) => setForm(f => ({ ...f, [key]: val }));

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [revenueRes, withdrawalsRes, balanceRes, myWithdrawalsRes] = await Promise.all([
        axios.get('/api/admin/revenue'),
        axios.get('/api/admin/withdrawals/pending'),
        axios.get('/api/admin/revenue-balance'),
        axios.get('/api/admin/my-withdrawals'),
      ]);
      setRevenueData(revenueRes.data.data);
      setWithdrawals(withdrawalsRes.data.data.withdrawals);
      setBalance(balanceRes.data.data);
      setMyWithdrawals(myWithdrawalsRes.data.data.withdrawals);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawalAction = async (withdrawalId, action, rejectionReason = '') => {
    if (!confirm(action === 'approve' ? 'Approve this withdrawal?' : 'Reject this withdrawal?')) return;
    try {
      await axios.put(`/api/admin/withdrawals/${withdrawalId}/${action}`, { rejectionReason });
      toast.success(`Withdrawal ${action}d successfully`);
      fetchData();
    } catch (error) {
      toast.error(`Failed to ${action} withdrawal`);
    }
  };

  const handleReject = (withdrawalId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;
    handleWithdrawalAction(withdrawalId, 'reject', reason);
  };

  const handleAdminWithdraw = async (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    const avail = balance?.availableBalance || 0;
    if (amount > avail) {
      toast.error(`Insufficient balance. Available: ${formatUSD(avail)}`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.post('/api/admin/withdraw', { ...form, amount });
      toast.success(res.data.message);
      setShowWithdrawForm(false);
      setForm({ amount: '', withdrawalMethod: 'paypal', paypalEmail: '', accountName: '', accountNumber: '', bankName: '', swiftCode: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit withdrawal');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const availableBalance = balance?.availableBalance || 0;
  const totalWithdrawn   = balance?.totalWithdrawn   || 0;

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-7xl mx-auto px-4">

          <button onClick={() => navigate('/admin/dashboard')}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold text-gray-900 mb-8">Revenue & Withdrawals</h1>

          {/* Stats */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{formatUSD(revenueData?.totalRevenue || 0)}</div>
              <div className="text-xs text-gray-400">≈ Rs. {Math.round((revenueData?.totalRevenue || 0) * FALLBACK_RATE).toLocaleString()} NPR</div>
              <div className="text-sm text-gray-600 mt-1">Total Platform Revenue</div>
              <div className="text-xs text-gray-400 mt-1">{revenueData?.transactions || 0} transaction(s)</div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <Wallet className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{formatUSD(availableBalance)}</div>
              <div className="text-xs text-gray-400">Withdrawn: {formatUSD(totalWithdrawn)}</div>
              <div className="text-sm text-gray-600 mt-1">Available to Withdraw</div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{withdrawals.length}</div>
              <div className="text-sm text-gray-600 mt-1">Pending Guide Withdrawals</div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">15%</div>
              <div className="text-sm text-gray-600 mt-1">Platform Fee per Booking</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2">
            {[
              { key: 'revenue',        label: 'Revenue History' },
              { key: 'withdrawals',    label: `Guide Withdrawals${withdrawals.length > 0 ? ` (${withdrawals.length})` : ''}` },
              { key: 'my-withdrawals', label: 'My Withdrawals' },
            ].map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-colors ${
                  activeTab === tab.key ? 'bg-orange-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1 — Revenue History */}
          {activeTab === 'revenue' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Revenue Transactions</h2>
                <button className="flex items-center bg-orange-100 hover:bg-orange-200 text-orange-700 px-4 py-2 rounded-lg font-semibold transition-colors">
                  <Download className="w-4 h-4 mr-2" /> Export CSV
                </button>
              </div>
              {!revenueData || revenueData.revenue.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <DollarSign className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                  <p>No revenue transactions yet</p>
                </div>
              ) : (() => {
                const revTotal = revenueData.revenue.length;
                const revTotalPages = Math.ceil(revTotal / PAGE_SIZE);
                const pagedRev = revenueData.revenue.slice((revPage - 1) * PAGE_SIZE, revPage * PAGE_SIZE);
                return (
                  <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          {['Date','Tour','Tourist','Guide','Total','Revenue','Status'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {pagedRev.map(tx => (
                          <tr key={tx.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">{new Date(tx.createdAt).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{tx.booking.tour.title}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{tx.booking.tourist.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{tx.booking.guide.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">{formatUSD(tx.booking.totalAmount)}</td>
                            <td className="px-4 py-3 text-sm font-semibold text-green-600">{formatUSD(tx.amount)}</td>
                            <td className="px-4 py-3">
                              <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">Received</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {revTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 mt-4">
                      <button onClick={() => setRevPage(p => Math.max(1, p - 1))} disabled={revPage === 1}
                        className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">← Prev</button>
                      <span className="text-sm text-gray-500">Page {revPage} of {revTotalPages} · {revTotal} transactions</span>
                      <button onClick={() => setRevPage(p => Math.min(revTotalPages, p + 1))} disabled={revPage === revTotalPages}
                        className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">Next →</button>
                    </div>
                  )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 2 — Guide Pending Withdrawals */}
          {activeTab === 'withdrawals' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Pending Guide Withdrawal Requests</h2>
              {withdrawals.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Check className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                  <p>No pending withdrawal requests</p>
                </div>
              ) : (() => {
                const wdTotalPages = Math.ceil(withdrawals.length / PAGE_SIZE);
                const pagedWd = withdrawals.slice((wdPage - 1) * PAGE_SIZE, wdPage * PAGE_SIZE);
                return (<>
                <div className="space-y-4">
                  {pagedWd.map(w => {
                    const amountNpr = Math.round(parseFloat(w.amount) * FALLBACK_RATE);
                    return (
                      <div key={w.id} className="border border-gray-200 rounded-xl p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                              <Users className="w-6 h-6 text-orange-600" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{w.guide.name}</p>
                              <p className="text-sm text-gray-500">{w.guide.email}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-gray-900">{formatUSD(w.amount)}</p>
                            <p className="text-sm text-gray-400">≈ Rs. {amountNpr.toLocaleString()} NPR</p>
                            <span className="inline-block mt-1 text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{methodLabel(w.withdrawalMethod)}</span>
                            <p className="text-xs text-gray-400 mt-1">{new Date(w.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4 mb-4">
                          <p className="font-semibold text-sm text-gray-700 mb-2">
                            {w.withdrawalMethod === 'paypal' ? 'PayPal Details' : w.withdrawalMethod === 'khalti' ? 'Khalti Details' : 'Bank Details'}
                          </p>
                          <div className="grid md:grid-cols-2 gap-2 text-sm">
                            {w.withdrawalMethod === 'paypal' ? (
                              <>
                                <div><span className="text-gray-500">PayPal Email:</span> <span className="font-medium">{w.paypalEmail}</span></div>
                                {w.paypalPayoutId && <div><span className="text-gray-500">Payout ID:</span> <span className="font-medium text-blue-700 text-xs">{w.paypalPayoutId}</span></div>}
                              </>
                            ) : w.withdrawalMethod === 'khalti' ? (
                              <>
                                <div><span className="text-gray-500">Khalti Mobile:</span> <span className="font-medium">{w.khaltiId}</span></div>
                                <div><span className="text-gray-500">Account Name:</span> <span className="font-medium">{w.accountName}</span></div>
                              </>
                            ) : (
                              <>
                                <div><span className="text-gray-500">Account Name:</span> <span className="font-medium">{w.accountName}</span></div>
                                <div><span className="text-gray-500">Account #:</span> <span className="font-medium">{w.accountNumber}</span></div>
                                <div><span className="text-gray-500">Bank:</span> <span className="font-medium">{w.bankName}</span></div>
                                {w.swiftCode && <div><span className="text-gray-500">SWIFT:</span> <span className="font-medium">{w.swiftCode}</span></div>}
                              </>
                            )}
                          </div>
                        </div>

                        {w.withdrawalMethod === 'paypal' && w.paypalPayoutId ? (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-sm text-blue-800">
                            ✓ PayPal payout was initiated automatically (ID: {w.paypalPayoutId}). You may still reject if there is an issue.
                          </div>
                        ) : w.withdrawalMethod === 'khalti' ? (
                          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4 text-sm text-purple-800">
                            🟣 Manual transfer required. Send Rs. {amountNpr.toLocaleString()} to Khalti mobile: <strong>{w.khaltiId}</strong>
                          </div>
                        ) : (
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4 text-sm text-gray-700">
                            🏦 Bank transfer required. Send {formatUSD(w.amount)} (Rs. {amountNpr.toLocaleString()}) to {w.bankName} ****{w.accountNumber?.slice(-4)}
                          </div>
                        )}

                        <div className="flex gap-3">
                          <button onClick={() => handleWithdrawalAction(w.id, 'approve')}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2">
                            <Check className="w-4 h-4" />
                            {w.withdrawalMethod === 'paypal' && w.paypalPayoutId ? 'Confirm & Mark Approved' : 'Approve'}
                          </button>
                          <button onClick={() => handleReject(w.id)}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2">
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {wdTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-4">
                    <button onClick={() => setWdPage(p => Math.max(1, p - 1))} disabled={wdPage === 1}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">← Prev</button>
                    <span className="text-sm text-gray-500">Page {wdPage} of {wdTotalPages} · {withdrawals.length} requests</span>
                    <button onClick={() => setWdPage(p => Math.min(wdTotalPages, p + 1))} disabled={wdPage === wdTotalPages}
                      className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">Next →</button>
                  </div>
                )}
                </>);
              })()}
            </div>
          )}

          {/* TAB 3 — Admin's Own Withdrawals */}
          {activeTab === 'my-withdrawals' && (
            <div className="space-y-6">
              {/* Balance card */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Available Platform Balance</p>
                    <p className="text-4xl font-bold text-gray-900">{formatUSD(availableBalance)}</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Total earned: {formatUSD(balance?.totalRevenue || 0)} &nbsp;·&nbsp; Withdrawn: {formatUSD(totalWithdrawn)}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowWithdrawForm(v => !v)}
                    disabled={availableBalance <= 0}
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-semibold transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Withdraw Funds
                    {showWithdrawForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {showWithdrawForm && (
                  <form onSubmit={handleAdminWithdraw} className="mt-6 pt-6 border-t border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">New Withdrawal Request</h3>

                    {/* Amount */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Amount (USD) <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">$</span>
                        <input type="number" min="1" step="0.01" max={availableBalance}
                          value={form.amount} onChange={e => setF('amount', e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-8 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                          required />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Max: {formatUSD(availableBalance)}</p>
                    </div>

                    {/* Method */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Withdrawal Method</label>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { value: 'paypal', label: '🔵 PayPal',       sub: 'Instant (sandbox)' },
                          { value: 'bank',   label: '🏦 Bank Transfer', sub: '3–5 business days' },
                        ].map(opt => (
                          <button key={opt.value} type="button" onClick={() => setF('withdrawalMethod', opt.value)}
                            className={`p-3 border-2 rounded-xl text-left transition-all ${
                              form.withdrawalMethod === opt.value ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'
                            }`}>
                            <p className="font-semibold text-sm text-gray-900">{opt.label}</p>
                            <p className="text-xs text-gray-500">{opt.sub}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* PayPal fields */}
                    {form.withdrawalMethod === 'paypal' && (
                      <div className="mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-3">PayPal Details</p>
                        <label className="block text-sm font-medium text-gray-700 mb-1">PayPal Email <span className="text-red-500">*</span></label>
                        <input type="email" value={form.paypalEmail} onChange={e => setF('paypalEmail', e.target.value)}
                          placeholder="your-paypal@email.com"
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                          required />
                        <p className="text-xs text-blue-600 mt-2">
                          🔵 PayPal payouts are processed automatically via the PayPal Payouts API. In sandbox mode, funds arrive instantly.
                        </p>
                      </div>
                    )}

                    {/* Bank fields */}
                    {form.withdrawalMethod === 'bank' && (
                      <div className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Bank Details</p>
                        <div className="grid md:grid-cols-2 gap-3">
                          {[
                            { key: 'accountName',   label: 'Account Holder Name', placeholder: 'Full name', req: true },
                            { key: 'bankName',       label: 'Bank Name',           placeholder: 'e.g. NIC Asia Bank', req: true },
                            { key: 'accountNumber', label: 'Account Number',       placeholder: 'Account number', req: true },
                            { key: 'swiftCode',     label: 'SWIFT Code (optional)',placeholder: 'e.g. NICBNPKA', req: false },
                          ].map(fi => (
                            <div key={fi.key}>
                              <label className="block text-sm font-medium text-gray-700 mb-1">{fi.label}</label>
                              <input type="text" value={form[fi.key]} onChange={e => setF(fi.key, e.target.value)}
                                placeholder={fi.placeholder} required={fi.req}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button type="submit" disabled={submitting}
                        className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2">
                        {submitting
                          ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing…</>
                          : <><Send className="w-4 h-4" /> {form.withdrawalMethod === 'paypal' ? '🔵 Send via PayPal' : '🏦 Submit Bank Withdrawal'}</>}
                      </button>
                      <button type="button" onClick={() => setShowWithdrawForm(false)}
                        className="px-6 py-3 border border-gray-300 text-gray-600 hover:bg-gray-50 rounded-xl font-semibold transition-colors">
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* History */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">My Withdrawal History</h3>
                {myWithdrawals.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Wallet className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                    <p>No withdrawals yet</p>
                  </div>
                ) : (() => {
                  const myWdTotalPages = Math.ceil(myWithdrawals.length / PAGE_SIZE);
                  const pagedMyWd = myWithdrawals.slice((myWdPage - 1) * PAGE_SIZE, myWdPage * PAGE_SIZE);
                  return (<>
                  <div className="space-y-3">
                    {pagedMyWd.map(w => {
                      const amountNpr = Math.round(parseFloat(w.amount) * FALLBACK_RATE);
                      return (
                        <div key={w.id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 border border-gray-100 rounded-xl p-4 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              w.status === 'APPROVED' ? 'bg-green-100' : w.status === 'REJECTED' ? 'bg-red-100' : 'bg-yellow-100'
                            }`}>
                              {w.status === 'APPROVED'
                                ? <Check className="w-5 h-5 text-green-600" />
                                : w.status === 'REJECTED'
                                ? <XCircle className="w-5 h-5 text-red-500" />
                                : <Clock className="w-5 h-5 text-yellow-500" />}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{formatUSD(w.amount)}</p>
                              <p className="text-xs text-gray-400">≈ Rs. {amountNpr.toLocaleString()} · {methodLabel(w.withdrawalMethod)}</p>
                              {w.withdrawalMethod === 'paypal' && w.paypalEmail && <p className="text-xs text-blue-600">{w.paypalEmail}</p>}
                              {w.withdrawalMethod === 'paypal' && w.paypalPayoutId && <p className="text-xs text-gray-400">Payout ID: {w.paypalPayoutId}</p>}
                              {w.withdrawalMethod === 'bank' && w.bankName && <p className="text-xs text-gray-400">{w.bankName} · ****{w.accountNumber?.slice(-4)}</p>}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 md:text-right">
                            <div>
                              <StatusBadge status={w.status} />
                              <p className="text-xs text-gray-400 mt-1">{new Date(w.createdAt).toLocaleDateString()}</p>
                              {w.rejectionReason && <p className="text-xs text-red-500 mt-0.5">Reason: {w.rejectionReason}</p>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {myWdTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 mt-4">
                      <button onClick={() => setMyWdPage(p => Math.max(1, p - 1))} disabled={myWdPage === 1}
                        className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">← Prev</button>
                      <span className="text-sm text-gray-500">Page {myWdPage} of {myWdTotalPages} · {myWithdrawals.length} withdrawals</span>
                      <button onClick={() => setMyWdPage(p => Math.min(myWdTotalPages, p + 1))} disabled={myWdPage === myWdTotalPages}
                        className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100">Next →</button>
                    </div>
                  )}
                  </>);
                })()}
              </div>
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
};

export default AdminRevenue;