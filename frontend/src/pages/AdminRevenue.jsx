import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, TrendingUp, Calendar, Users, Check, XCircle, Clock, ArrowLeft, Download } from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { formatUSD } from '../utils/currency';

const FALLBACK_RATE = 135;


const AdminRevenue = () => {
  const navigate = useNavigate();
  const [revenueData, setRevenueData] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('revenue');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [revenueRes, withdrawalsRes] = await Promise.all([
        axios.get('/api/admin/revenue'),
        axios.get('/api/admin/withdrawals/pending')
      ]);

      setRevenueData(revenueRes.data.data);
      setWithdrawals(withdrawalsRes.data.data.withdrawals);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawalAction = async (withdrawalId, action, rejectionReason = '') => {
    const confirmMsg = action === 'approve' 
      ? 'Are you sure you want to approve this withdrawal?' 
      : 'Are you sure you want to reject this withdrawal?';
    
    if (!confirm(confirmMsg)) return;

    try {
      await axios.put(`/api/admin/withdrawals/${withdrawalId}/${action}`, {
        rejectionReason
      });

      toast.success(`Withdrawal ${action}d successfully`);
      fetchData();
    } catch (error) {
      console.error(`${action} withdrawal error:`, error);
      toast.error(`Failed to ${action} withdrawal`);
    }
  };

  const handleReject = (withdrawalId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;
    
    handleWithdrawalAction(withdrawalId, 'reject', reason);
  };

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
      <div className="max-w-7xl mx-auto px-4">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Revenue & Withdrawals</h1>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {formatUSD(revenueData?.totalRevenue || 0)}
            </div>
            <div className="text-sm text-gray-500">
              ≈ Rs. {Math.round((revenueData?.totalRevenue || 0) * FALLBACK_RATE).toLocaleString()} NPR
            </div>
            <div className="text-sm text-gray-600">Total Platform Revenue</div>
            <div className="text-xs text-gray-500 mt-2">
              {revenueData?.transactions || 0} transaction(s)
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {withdrawals.length}
            </div>
            <div className="text-sm text-gray-600">Pending Withdrawals</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">15%</div>
            <div className="text-sm text-gray-600">Platform Fee</div>
            <div className="text-xs text-gray-500 mt-2">Per booking</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {new Date().toLocaleDateString('en-US', { month: 'short' })}
            </div>
            <div className="text-sm text-gray-600">Current Month</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6 flex gap-2">
          <button
            onClick={() => setActiveTab('revenue')}
            className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-colors ${
              activeTab === 'revenue'
                ? 'bg-orange-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Revenue History
          </button>
          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-colors ${
              activeTab === 'withdrawals'
                ? 'bg-orange-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Pending Withdrawals {withdrawals.length > 0 && `(${withdrawals.length})`}
          </button>
        </div>

        {/* Content */}
        {activeTab === 'revenue' ? (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Revenue Transactions</h2>
              <button className="flex items-center bg-orange-100 hover:bg-orange-200 text-orange-700 px-4 py-2 rounded-lg font-semibold transition-colors">
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>

            {!revenueData || revenueData.revenue.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <DollarSign className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No revenue transactions yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tour</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tourist</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Guide</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Total</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Revenue</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {revenueData.revenue.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {new Date(transaction.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {transaction.booking.tour.title}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {transaction.booking.tourist.name}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {transaction.booking.guide.name}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {formatUSD(transaction.booking.totalAmount)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-green-600">
                          {formatUSD(transaction.amount)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className="inline-flex items-center bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-semibold">
                            Received
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Pending Withdrawal Requests</h2>

            {withdrawals.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Check className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No pending withdrawal requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {withdrawals.map((withdrawal) => {
                  const methodLabel = withdrawal.withdrawalMethod === 'paypal' ? '🔵 PayPal'
                    : withdrawal.withdrawalMethod === 'khalti' ? '🟣 Khalti' : '🏦 Bank';
                  const amountNpr = Math.round(parseFloat(withdrawal.amount) * FALLBACK_RATE);

                  return (
                  <div key={withdrawal.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                            <Users className="w-6 h-6 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{withdrawal.guide.name}</p>
                            <p className="text-sm text-gray-600">{withdrawal.guide.email}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900">
                          {formatUSD(withdrawal.amount)}
                        </p>
                        <p className="text-sm text-gray-500">
                          ≈ Rs. {amountNpr.toLocaleString()} NPR
                        </p>
                        <span className="inline-block mt-1 text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {methodLabel}
                        </span>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(withdrawal.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <p className="text-sm font-semibold text-gray-700 mb-3">
                        {withdrawal.withdrawalMethod === 'paypal' ? 'PayPal Details:'
                          : withdrawal.withdrawalMethod === 'khalti' ? 'Khalti Details:'
                          : 'Bank Details:'}
                      </p>
                      <div className="grid md:grid-cols-2 gap-3 text-sm">
                        {withdrawal.withdrawalMethod === 'paypal' ? (
                          <>
                            <div>
                              <span className="text-gray-600">PayPal Email:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.paypalEmail}</span>
                            </div>
                            {withdrawal.paypalPayoutId && (
                              <div>
                                <span className="text-gray-600">Payout ID:</span>
                                <span className="ml-2 font-medium text-blue-700 text-xs">{withdrawal.paypalPayoutId}</span>
                              </div>
                            )}
                          </>
                        ) : withdrawal.withdrawalMethod === 'khalti' ? (
                          <>
                            <div>
                              <span className="text-gray-600">Khalti Mobile:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.khaltiId}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Account Name:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.accountName}</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <span className="text-gray-600">Account Name:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.accountName}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Account Number:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.accountNumber}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Bank Name:</span>
                              <span className="ml-2 font-medium text-gray-900">{withdrawal.bankName}</span>
                            </div>
                            {withdrawal.swiftCode && (
                              <div>
                                <span className="text-gray-600">SWIFT Code:</span>
                                <span className="ml-2 font-medium text-gray-900">{withdrawal.swiftCode}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {withdrawal.withdrawalMethod === 'paypal' && withdrawal.paypalPayoutId ? (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-sm text-blue-800">
                        ✓ PayPal payout was initiated automatically (Payout ID: {withdrawal.paypalPayoutId}). You may still reject if there is an issue.
                      </div>
                    ) : withdrawal.withdrawalMethod === 'khalti' ? (
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4 text-sm text-purple-800">
                        🟣 Khalti withdrawals require manual transfer. Send Rs. {amountNpr.toLocaleString()} to Khalti mobile: <strong>{withdrawal.khaltiId}</strong>
                      </div>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4 text-sm text-gray-700">
                        🏦 Bank transfer: Send {formatUSD(withdrawal.amount)} (Rs. {amountNpr.toLocaleString()}) to {withdrawal.bankName} account ending ****{withdrawal.accountNumber?.slice(-4)}
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleWithdrawalAction(withdrawal.id, 'approve')}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center"
                      >
                        <Check className="w-5 h-5 mr-2" />
                        {withdrawal.withdrawalMethod === 'paypal' && withdrawal.paypalPayoutId
                          ? 'Confirm & Mark Approved'
                          : 'Approve Withdrawal'}
                      </button>
                      <button
                        onClick={() => handleReject(withdrawal.id)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center"
                      >
                        <XCircle className="w-5 h-5 mr-2" />
                        Reject
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    </Layout>
  );
};

export default AdminRevenue;