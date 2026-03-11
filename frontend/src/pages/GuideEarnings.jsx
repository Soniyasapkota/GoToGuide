import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, TrendingUp, Calendar, CreditCard, Check, Clock, XCircle, ArrowLeft } from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';

const GuideEarnings = () => {
  const navigate = useNavigate();
  const [earnings, setEarnings] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  
  const [withdrawalForm, setWithdrawalForm] = useState({
    amount: '',
    accountName: '',
    accountNumber: '',
    bankName: '',
    swiftCode: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [earningsRes, bookingsRes, withdrawalsRes] = await Promise.all([
        axios.get('/api/withdrawals/earnings'),
        axios.get('/api/bookings/guide-bookings'),
        axios.get('/api/withdrawals/my-requests')
      ]);

      setEarnings(earningsRes.data.data);
      setBookings(bookingsRes.data.data.bookings.filter(b => 
        b.status === 'CONFIRMED' && b.paymentStatus === 'SUCCEEDED'
      ));
      setWithdrawals(withdrawalsRes.data.data.withdrawals);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load earnings data');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawalRequest = async (e) => {
    e.preventDefault();

    if (parseFloat(withdrawalForm.amount) > earnings.availableBalance) {
      toast.error('Insufficient balance');
      return;
    }

    try {
      await axios.post('/api/withdrawals/request', withdrawalForm);
      toast.success('Withdrawal request submitted successfully!');
      setShowWithdrawModal(false);
      setWithdrawalForm({
        amount: '',
        accountName: '',
        accountNumber: '',
        bankName: '',
        swiftCode: ''
      });
      fetchData();
    } catch (error) {
      console.error('Withdrawal request error:', error);
      toast.error(error.response?.data?.message || 'Failed to submit request');
    }
  };

  const getWithdrawalStatusBadge = (status) => {
    const configs = {
      PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock, label: 'Pending' },
      APPROVED: { bg: 'bg-blue-100', text: 'text-blue-700', icon: Check, label: 'Approved' },
      COMPLETED: { bg: 'bg-green-100', text: 'text-green-700', icon: Check, label: 'Completed' },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle, label: 'Rejected' }
    };

    const config = configs[status] || configs.PENDING;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center ${config.bg} ${config.text} px-3 py-1 rounded-full text-xs font-semibold`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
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
          onClick={() => navigate('/guide/dashboard')}
          className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Earnings & Withdrawals</h1>

        {/* Earnings Summary Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              ${earnings?.totalEarnings.toFixed(2) || '0.00'}
            </div>
            <div className="text-sm text-gray-600">Total Earnings</div>
            <div className="text-xs text-gray-500 mt-2">
              From {earnings?.bookings || 0} booking(s)
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              ${earnings?.availableBalance.toFixed(2) || '0.00'}
            </div>
            <div className="text-sm text-gray-600">Available Balance</div>
            <div className="text-xs text-gray-500 mt-2">Ready to withdraw</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              ${earnings?.totalWithdrawn.toFixed(2) || '0.00'}
            </div>
            <div className="text-sm text-gray-600">Total Withdrawn</div>
            <div className="text-xs text-gray-500 mt-2">
              {withdrawals.filter(w => w.status === 'COMPLETED').length} withdrawal(s)
            </div>
          </div>
        </div>

        {/* Withdraw Button */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Request Withdrawal</h2>
              <p className="text-gray-600">
                Withdraw your earnings to your bank account. Processing takes 3-5 business days.
              </p>
            </div>
            <button
              onClick={() => setShowWithdrawModal(true)}
              disabled={!earnings || earnings.availableBalance <= 0}
              className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white px-8 py-3 rounded-xl font-semibold transition-colors"
            >
              Withdraw Funds
            </button>
          </div>
        </div>

        {/* Earnings History */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Earnings History</h2>
          
          {bookings.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <DollarSign className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No earnings yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tour</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tourist</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Earnings</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {new Date(booking.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {booking.tour.title}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {booking.tourist.name}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        ${parseFloat(booking.totalAmount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-green-600">
                        ${parseFloat(booking.guideEarnings).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="inline-flex items-center bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-semibold">
                          Paid
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Withdrawal History */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Withdrawal History</h2>
          
          {withdrawals.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No withdrawal requests yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {withdrawals.map((withdrawal) => (
                <div key={withdrawal.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-lg font-bold text-gray-900">
                        ${parseFloat(withdrawal.amount).toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600">
                        Requested: {new Date(withdrawal.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {getWithdrawalStatusBadge(withdrawal.status)}
                  </div>

                  <div className="grid md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600">Bank:</span>
                      <span className="ml-2 font-medium text-gray-900">{withdrawal.bankName}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Account:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        ****{withdrawal.accountNumber.slice(-4)}
                      </span>
                    </div>
                  </div>

                  {withdrawal.status === 'REJECTED' && withdrawal.rejectionReason && (
                    <div className="mt-3 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-700">
                        <span className="font-semibold">Rejection Reason:</span> {withdrawal.rejectionReason}
                      </p>
                    </div>
                  )}

                  {withdrawal.status === 'COMPLETED' && withdrawal.transferredAt && (
                    <div className="mt-3 p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-700">
                        Transferred on: {new Date(withdrawal.transferredAt).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Request Withdrawal</h2>
            
            <form onSubmit={handleWithdrawalRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Amount *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    max={earnings?.availableBalance || 0}
                    value={withdrawalForm.amount}
                    onChange={(e) => setWithdrawalForm({ ...withdrawalForm, amount: e.target.value })}
                    className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="0.00"
                    required
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Available: ${earnings?.availableBalance.toFixed(2) || '0.00'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Account Name *
                </label>
                <input
                  type="text"
                  value={withdrawalForm.accountName}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, accountName: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Account Number *
                </label>
                <input
                  type="text"
                  value={withdrawalForm.accountNumber}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, accountNumber: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="1234567890"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Bank Name *
                </label>
                <input
                  type="text"
                  value={withdrawalForm.bankName}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, bankName: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="ABC Bank"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  SWIFT Code (Optional)
                </label>
                <input
                  type="text"
                  value={withdrawalForm.swiftCode}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, swiftCode: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="ABCDEFGH"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  Your withdrawal will be reviewed by our admin team. Approved withdrawals typically arrive within 3-5 business days.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition-colors"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    </Layout>
  );
};

export default GuideEarnings;