import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Loader } from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

/**
 * KhaltiCallback
 *
 * Khalti redirects the user here after payment with these query params:
 *   pidx, status, transaction_id, tidx, amount, mobile,
 *   purchase_order_id, purchase_order_name, total_amount
 *
 * We pass them to our backend /api/khalti/verify which does a server-side
 * lookup and updates the booking.
 */
const KhaltiCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState(null); // 'success' | 'failed' | 'cancelled'

  useEffect(() => {
    verifyPayment();
  }, []);

  const verifyPayment = async () => {
    const pidx             = searchParams.get('pidx');
    const status           = searchParams.get('status');
    const purchaseOrderId  = searchParams.get('purchase_order_id');
    const transactionId    = searchParams.get('transaction_id');
    const amount           = searchParams.get('amount');

    // Quick guard: if Khalti itself says cancelled, no need to call backend
    if (status === 'User canceled') {
      setResult('cancelled');
      setVerifying(false);
      return;
    }

    try {
      const response = await axios.post('/api/khalti/verify', {
        pidx,
        purchase_order_id: purchaseOrderId,
        status,
        transaction_id: transactionId,
        amount
      });

      if (response.data.status === 'success') {
        setResult('success');
        toast.success('Payment verified! Your booking is confirmed.');
      } else {
        setResult('failed');
        toast.error('Payment verification failed.');
      }
    } catch (error) {
      console.error('Khalti verification error:', error);
      const serverStatus = error?.response?.data?.data?.lookup?.status;
      if (serverStatus === 'User canceled') {
        setResult('cancelled');
      } else {
        setResult('failed');
        toast.error(error?.response?.data?.message || 'Payment verification failed');
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleContinue = () => {
    if (result === 'success') {
      navigate('/tourist/bookings', { 
        state: { 
          message: 'Booking confirmed successfully!',
          refreshNotifications: true  // tells Header to re-fetch notifications
        } 
      });
    } else {
      navigate('/tours');
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
          <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Loader className="w-10 h-10 text-purple-600 animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Verifying Payment</h2>
          <p className="text-gray-500">Please wait while we confirm your payment with Khalti...</p>
        </div>
      </div>
    );
  }

  const config = {
    success: {
      icon: <CheckCircle className="w-12 h-12 text-green-600" />,
      bg: 'bg-green-100',
      title: 'Payment Successful!',
      message: 'Your booking has been confirmed. You will receive a confirmation email shortly.',
      btnText: 'View My Bookings',
      btnClass: 'bg-green-600 hover:bg-green-700'
    },
    failed: {
      icon: <XCircle className="w-12 h-12 text-red-600" />,
      bg: 'bg-red-100',
      title: 'Payment Failed',
      message: 'Your payment could not be processed. Please try booking again.',
      btnText: 'Browse Tours',
      btnClass: 'bg-red-600 hover:bg-red-700'
    },
    cancelled: {
      icon: <Clock className="w-12 h-12 text-yellow-600" />,
      bg: 'bg-yellow-100',
      title: 'Payment Cancelled',
      message: 'You cancelled the payment. Your booking has not been confirmed.',
      btnText: 'Browse Tours',
      btnClass: 'bg-yellow-600 hover:bg-yellow-700'
    }
  };

  const c = config[result] || config.failed;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
        <div className={`w-20 h-20 ${c.bg} rounded-full flex items-center justify-center mx-auto mb-6`}>
          {c.icon}
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">{c.title}</h2>
        <p className="text-gray-500 mb-8">{c.message}</p>

        {result === 'success' && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-sm text-green-800 font-semibold mb-1">What's next?</p>
            <ul className="text-sm text-green-700 space-y-1 list-disc list-inside">
              <li>Check your email for booking confirmation</li>
              <li>Message your guide from My Bookings</li>
              <li>Be ready 15 min before tour start time</li>
            </ul>
          </div>
        )}

        <button
          onClick={handleContinue}
          className={`w-full ${c.btnClass} text-white py-4 rounded-xl font-bold transition-colors`}
        >
          {c.btnText}
        </button>

        {result !== 'success' && (
          <button
            onClick={() => navigate(-1)}
            className="w-full mt-3 bg-gray-100 hover:bg-gray-200 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
          >
            Go Back
          </button>
        )}
      </div>
    </div>
  );
};

export default KhaltiCallback;