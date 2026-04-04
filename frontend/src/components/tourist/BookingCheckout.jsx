import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import {
  Calendar, Users, CreditCard, Check, AlertCircle,
  ArrowLeft, Wallet, Globe, Smartphone
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import { DualPrice, useDualPrice, formatUSD } from '../../utils/currency';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Returns only availability slots that:
 *  - have not already passed (endDate > today)
 *  - are not currently ongoing (startDate > today + 2 days advance rule)
 *  - still have open spots
 */
function getAvailableSlots(tour) {
  if (!tour?.availability) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const twoDaysFromNow = new Date(today);
  twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

  return tour.availability.filter((slot) => {
    const start = new Date(slot.startDate);
    const end = new Date(slot.endDate);

    // Tour already ended
    if (end < today) return false;
    // Tour is ongoing or starts within 2-day advance window
    if (start <= twoDaysFromNow) return false;

    // Check remaining spots
    const booked = (slot.bookings || [])
      .filter((b) => b.status !== 'CANCELLED')
      .reduce((sum, b) => sum + b.numberOfPeople, 0);

    return slot.maxBookings - booked > 0;
  });
}

function spotsLeft(slot) {
  const booked = (slot.bookings || [])
    .filter((b) => b.status !== 'CANCELLED')
    .reduce((sum, b) => sum + b.numberOfPeople, 0);
  return slot.maxBookings - booked;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric'
  });
}

// ─── Stripe Payment Form ─────────────────────────────────────────────────────

const StripePaymentForm = ({ booking, clientSecret, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: elements.getElement(CardElement) }
      });

      if (error) {
        toast.error(error.message);
      } else if (paymentIntent.status === 'succeeded') {
        await axios.post('/api/bookings/verify-stripe-payment', {
          bookingId: booking.id,
          paymentIntentId: paymentIntent.id
        });
        toast.success('Payment successful!');
        onSuccess();
      }
    } catch (err) {
      console.error('Stripe payment error:', err);
      toast.error('Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-700 mb-3">Card Details</label>
        <div className="bg-white rounded-lg p-4 border border-gray-300">
          <CardElement
            options={{
              style: {
                base: { fontSize: '16px', color: '#424770', '::placeholder': { color: '#aab7c4' } },
                invalid: { color: '#9e2146' }
              }
            }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Test card: 4242 4242 4242 4242 | Any future date | Any 3 digits
        </p>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!stripe || processing}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-bold transition-colors flex items-center justify-center"
      >
        {processing ? (
          <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Processing...</>
        ) : (
          <><CreditCard className="w-5 h-5 mr-2" />Pay {formatUSD(booking.totalAmount)}</>
        )}
      </button>
    </div>
  );
};

// ─── PayPal Payment Form ──────────────────────────────────────────────────────

const PayPalPaymentForm = ({ booking, onSuccess }) => {
  const [processing, setProcessing] = useState(false);

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-700 mb-4">
          Click the PayPal button below to complete your payment securely.
        </p>
        <PayPalButtons
          style={{ layout: 'vertical', label: 'pay' }}
          disabled={processing}
          createOrder={async () => {
            try {
              const response = await axios.post('/api/bookings/create-paypal-order', {
                bookingId: booking.id
              });
              return response.data.data.orderId;
            } catch (error) {
              toast.error(error.response?.data?.message || 'Failed to initialize payment');
              throw error;
            }
          }}
          onApprove={async (data) => {
            setProcessing(true);
            try {
              await axios.post('/api/bookings/verify-paypal-payment', {
                orderId: data.orderID,
                bookingReference: booking.bookingReference
              });
              toast.success('Payment successful! Your booking is confirmed.');
              onSuccess();
            } catch (error) {
              toast.error('Payment verification failed');
              setProcessing(false);
            }
          }}
          onError={() => { toast.error('Payment failed'); setProcessing(false); }}
          onCancel={() => { toast('Payment cancelled'); setProcessing(false); }}
        />
      </div>
      {processing && (
        <div className="flex items-center justify-center py-4">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2" />
          <span className="text-gray-600">Verifying payment...</span>
        </div>
      )}
    </div>
  );
};

// ─── Khalti Payment Form ──────────────────────────────────────────────────────

const KhaltiPaymentForm = ({ booking }) => {
  const [loading, setLoading] = useState(false);
  // rateInfo holds the live conversion returned by the backend after initiation
  const [rateInfo, setRateInfo] = useState(null);

  const handleKhaltiPay = async () => {
    setLoading(true);
    try {
      const response = await axios.post('/api/khalti/initiate', {
        bookingId: booking.id
      });
      const { payment_url, amountNpr, exchangeRate } = response.data.data;
      setRateInfo({ amountNpr, exchangeRate });
      // Small delay so the user can see the converted amount before redirect
      await new Promise((r) => setTimeout(r, 800));
      window.location.href = payment_url;
    } catch (error) {
      console.error('Khalti initiate error:', error);
      toast.error(error?.response?.data?.message || 'Failed to initiate Khalti payment');
      setLoading(false);
    }
  };

  const usd = formatUSD(booking.totalAmount);

  return (
    <div className="space-y-6">
      {/* Currency conversion info box */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-purple-900 w-full">
            <p className="font-semibold mb-2">How to pay with Khalti:</p>
            <ol className="list-decimal list-inside space-y-1 text-purple-700">
              <li>Click "Pay with Khalti" below</li>
              <li>You'll be redirected to Khalti's secure portal</li>
              <li>Login with your Khalti ID and MPIN</li>
              <li>Confirm payment with OTP</li>
              <li>You'll be returned here with confirmation</li>
            </ol>
            <p className="text-xs text-purple-600 mt-2">
              Sandbox test: ID 9800000000, MPIN 1111, OTP 987654
            </p>
          </div>
        </div>
      </div>

      {/* Live conversion display */}
      <div className="bg-white border border-purple-200 rounded-lg p-4">
        <p className="text-xs text-gray-500 uppercase font-semibold mb-3 tracking-wide">Amount to be charged</p>
        <div className="flex items-center justify-between">
          <div className="text-center flex-1">
            <p className="text-2xl font-bold text-gray-900">{usd}</p>
            <p className="text-xs text-gray-500 mt-0.5">USD (tour price)</p>
          </div>
          <div className="text-gray-400 text-xl font-light px-3">→</div>
          <div className="text-center flex-1">
            {rateInfo ? (
              <>
                <p className="text-2xl font-bold text-purple-700">
                  Rs. {rateInfo.amountNpr.toLocaleString('en-NP', { maximumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  NPR @ {rateInfo.exchangeRate} per USD
                </p>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-400 italic">Rate fetched on payment</p>
                <p className="text-xs text-gray-400 mt-0.5">Live rate applied</p>
              </>
            )}
          </div>
        </div>
        {rateInfo && (
          <p className="text-xs text-center text-purple-600 mt-3 font-medium">
            ✓ Live exchange rate applied — redirecting to Khalti...
          </p>
        )}
      </div>

      <button
        onClick={handleKhaltiPay}
        disabled={loading}
        className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-bold transition-colors flex items-center justify-center gap-3"
      >
        {loading ? (
          <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          {rateInfo ? 'Redirecting to Khalti...' : 'Fetching rate & preparing...'}</>
        ) : (
          <>
            <span className="bg-white text-purple-600 text-xs font-extrabold px-2 py-0.5 rounded">K</span>
            Pay ${usd} USD with Khalti
          </>
        )}
      </button>

      <p className="text-xs text-center text-gray-500">
        Your USD amount is converted to NPR at the live exchange rate. Khalti is Nepal's trusted digital payment platform.
      </p>
    </div>
  );
};

// ─── Main Checkout Component ──────────────────────────────────────────────────

const BookingCheckout = () => {
  const navigate = useNavigate();
  const { tourId } = useParams();
  const location = useLocation();
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [step, setStep] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const [booking, setBooking] = useState(null);
  const [stripeClientSecret, setStripeClientSecret] = useState(null);

  // Pre-fill from TourDetail if navigated with state
  const preselected = location.state || {};

  const [formData, setFormData] = useState({
    availabilityId: preselected.availabilityId || '',
    numberOfPeople: preselected.preselectedPeople || 1,
    startDate: preselected.preselectedDate || '',
    specialRequests: ''
  });

  // Selected slot object (kept separately so we don't re-fetch)
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => { fetchTour(); }, [tourId]);

  // Once tour loads, pre-fill selectedSlot from navigation state
  useEffect(() => {
    if (!tour || !preselected.availabilityId) return;
    const slot = getAvailableSlots(tour).find(s => s.id === preselected.availabilityId);
    if (slot) setSelectedSlot(slot);
  }, [tour]);

  // Cleanup: delete abandoned PENDING booking on unmount
  useEffect(() => {
    return () => {
      if (booking && booking.status === 'PENDING' && booking.paymentStatus === 'PENDING') {
        axios.delete(`/api/bookings/${booking.id}/abandon`).catch(() => {});
      }
    };
  }, [booking]);

  const fetchTour = async () => {
    try {
      const response = await axios.get(`/api/tours/${tourId}`);
      setTour(response.data.data.tour);
    } catch {
      toast.error('Failed to load tour');
      navigate('/tours');
    } finally {
      setLoading(false);
    }
  };

  const availableSlots = tour ? getAvailableSlots(tour) : [];

  const handleSlotChange = (e) => {
    const id = e.target.value;
    const slot = availableSlots.find((s) => s.id === id);
    setSelectedSlot(slot || null);
    setFormData({
      ...formData,
      availabilityId: id,
      startDate: slot ? new Date(slot.startDate).toISOString().split('T')[0] : ''
    });
  };

  const handleContinueToPayment = (e) => {
    e.preventDefault();
    if (!formData.availabilityId || !formData.startDate) {
      toast.error('Please select an availability slot');
      return;
    }
    setStep(2);
  };

  const handlePaymentMethodSelect = async (method) => {
    setSelectedPaymentMethod(method);
    setCreating(true);
    try {
      const response = await axios.post('/api/bookings/create', {
        tourId,
        ...formData,
        paymentMethod: method === 'khalti' ? 'stripe' : method // backend accepts stripe/paypal; khalti is handled separately
      });

      const { booking: newBooking, payment } = response.data.data;
      setBooking(newBooking);

      if (method === 'stripe') {
        setStripeClientSecret(payment.clientSecret);
      }

      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create booking');
    } finally {
      setCreating(false);
    }
  };

  const handlePaymentSuccess = () => {
    navigate('/tourist/bookings', { 
      state: { 
        message: 'Booking confirmed successfully!',
        refreshNotifications: true   // tells Header to re-fetch notifications
      } 
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!tour) return null;

  const totalPrice = parseFloat(tour.price) * formData.numberOfPeople;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">

        {/* Back button */}
        <button
          onClick={() => step === 1 ? navigate(-1) : setStep(step - 1)}
          className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </button>

        {/* Progress steps */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold ${
                step > s ? 'bg-orange-600 text-white' :
                step === s ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
              }`}>
                {step > s ? <Check className="w-6 h-6" /> : s}
              </div>
              {i < 2 && (
                <div className="w-24 h-1 bg-gray-300 mx-2">
                  <div className="h-full bg-orange-600 transition-all" style={{ width: step > s ? '100%' : '0%' }} />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h1 className="text-2xl font-bold text-gray-900 mb-6">
                {step === 1 ? 'Booking Details' : step === 2 ? 'Select Payment Method' : 'Complete Payment'}
              </h1>

              {/* ── Step 1: Booking Details ──────────────────────────────── */}
              {step === 1 && (
                <div className="space-y-6">
                  {/* Availability slot selector — only shows open slots */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Select Available Date *
                    </label>

                    {availableSlots.length === 0 ? (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                        <AlertCircle className="w-4 h-4 inline mr-2" />
                        No available slots for this tour right now. Check back later.
                      </div>
                    ) : (
                      <select
                        value={formData.availabilityId}
                        onChange={handleSlotChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        required
                      >
                        <option value="">Choose a date...</option>
                        {availableSlots.map((slot) => {
                          const left = spotsLeft(slot);
                          return (
                            <option key={slot.id} value={slot.id}>
                              {formatDate(slot.startDate)} → {formatDate(slot.endDate)}
                              {' '}({left} spot{left !== 1 ? 's' : ''} left)
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>

                  {/* Number of people */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Users className="w-4 h-4 inline mr-1" />
                      Number of People *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedSlot ? Math.min(spotsLeft(selectedSlot), tour.maxGroupSize) : tour.maxGroupSize}
                      value={formData.numberOfPeople}
                      onChange={(e) => setFormData({ ...formData, numberOfPeople: parseInt(e.target.value) || 1 })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      required
                    />
                    {selectedSlot && (
                      <p className="text-xs text-gray-500 mt-1">
                        Max: {Math.min(spotsLeft(selectedSlot), tour.maxGroupSize)} people for this slot
                      </p>
                    )}
                  </div>

                  {/* Special requests */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Special Requests (Optional)
                    </label>
                    <textarea
                      value={formData.specialRequests}
                      onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      placeholder="Dietary restrictions, accessibility needs, etc."
                    />
                  </div>

                  {/* Cancellation policy */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm text-blue-900">
                        <p className="font-semibold mb-1">Cancellation Policy:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Cancel 2+ days before: Full refund</li>
                          <li>Cancel 1–2 days before: 50% refund</li>
                          <li>Cancel &lt;24 hours: No refund</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleContinueToPayment}
                    disabled={availableSlots.length === 0}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-bold transition-colors"
                  >
                    Continue to Payment
                  </button>
                </div>
              )}

              {/* ── Step 2: Payment Method ───────────────────────────────── */}
              {step === 2 && (
                <div className="space-y-4">
                  {/* Show selected slot summary — no re-selection needed */}
                  {selectedSlot && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                      <p className="text-sm font-semibold text-orange-800 mb-1">Selected Tour Dates</p>
                      <p className="text-sm text-orange-700">
                        {formatDate(selectedSlot.startDate)} → {formatDate(selectedSlot.endDate)}
                      </p>
                      <p className="text-sm text-orange-700">
                        {formData.numberOfPeople} person{formData.numberOfPeople > 1 ? 's' : ''}
                        {' · '}<DualPrice usd={totalPrice} />
                      </p>
                    </div>
                  )}

                  <p className="text-gray-600 mb-4">Choose your preferred payment method</p>

                  {/* Khalti */}
                  <button
                    onClick={() => handlePaymentMethodSelect('khalti')}
                    disabled={creating && selectedPaymentMethod === 'khalti'}
                    className="w-full border-2 border-gray-200 hover:border-purple-500 rounded-xl p-6 text-left transition-all group disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                          <span className="text-2xl font-extrabold text-purple-600">K</span>
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Khalti</h3>
                          <p className="text-sm text-gray-600">Nepal's digital wallet & eBanking</p>
                          <p className="text-xs text-purple-600 font-semibold mt-1">
                            🇳🇵 <DualPrice usd={totalPrice} /> (Live NPR rate applied)
                          </p>
                        </div>
                      </div>
                      {creating && selectedPaymentMethod === 'khalti' && (
                        <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </button>

                  {/* PayPal */}
                  <button
                    onClick={() => handlePaymentMethodSelect('paypal')}
                    disabled={creating && selectedPaymentMethod === 'paypal'}
                    className="w-full border-2 border-gray-200 hover:border-blue-500 rounded-xl p-6 text-left transition-all group disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                          <Wallet className="w-8 h-8 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">PayPal</h3>
                          <p className="text-sm text-gray-600">Pay with PayPal balance or linked cards</p>
                          <p className="text-xs text-blue-600 font-semibold mt-1">
                            💰 <DualPrice usd={totalPrice} /> (Instant & Secure)
                          </p>
                        </div>
                      </div>
                      {creating && selectedPaymentMethod === 'paypal' && (
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </button>

                  {/* Stripe */}
                  <button
                    onClick={() => handlePaymentMethodSelect('stripe')}
                    disabled={creating && selectedPaymentMethod === 'stripe'}
                    className="w-full border-2 border-gray-200 hover:border-indigo-500 rounded-xl p-6 text-left transition-all group disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-indigo-100 rounded-lg flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                          <CreditCard className="w-8 h-8 text-indigo-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Credit/Debit Card</h3>
                          <p className="text-sm text-gray-600">Visa, Mastercard, or American Express</p>
                          <p className="text-xs text-indigo-600 font-semibold mt-1">
                            💳 <DualPrice usd={totalPrice} /> (Secure Payment)
                          </p>
                        </div>
                      </div>
                      {creating && selectedPaymentMethod === 'stripe' && (
                        <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </button>

                  <div className="bg-gray-50 rounded-lg p-4 mt-4">
                    <div className="flex items-start">
                      <Globe className="w-5 h-5 text-gray-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm text-gray-700">
                        <p className="font-semibold mb-1">Secure Payment</p>
                        <p>All transactions are encrypted. Your payment info is never stored on our servers.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 3: Payment Forms ────────────────────────────────── */}
              {step === 3 && selectedPaymentMethod === 'khalti' && booking && (
                <KhaltiPaymentForm booking={booking} />
              )}

              {step === 3 && selectedPaymentMethod === 'stripe' && booking && (
                <Elements stripe={stripePromise}>
                  <StripePaymentForm
                    booking={booking}
                    clientSecret={stripeClientSecret}
                    onSuccess={handlePaymentSuccess}
                  />
                </Elements>
              )}

              {step === 3 && selectedPaymentMethod === 'paypal' && booking && (
                <PayPalScriptProvider options={{
                  'client-id': import.meta.env.VITE_PAYPAL_CLIENT_ID,
                  currency: 'USD'
                }}>
                  <PayPalPaymentForm booking={booking} onSuccess={handlePaymentSuccess} />
                </PayPalScriptProvider>
              )}
            </div>
          </div>

          {/* Order Summary sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>

              <div className="space-y-4 mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">{tour.title}</h3>
                  <p className="text-sm text-gray-600">{tour.destination}</p>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 mr-2" />
                  {tour.duration} days
                </div>

                {selectedSlot && (
                  <div className="text-sm text-gray-600">
                    <p className="font-semibold">Selected Dates:</p>
                    <p>{formatDate(selectedSlot.startDate)}</p>
                    <p className="text-gray-400">to {formatDate(selectedSlot.endDate)}</p>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    <DualPrice usd={tour.price} /> × {formData.numberOfPeople} person(s)
                  </span>
                  <span className="font-semibold"><DualPrice usd={totalPrice} /></span>
                </div>
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t">
                  <span>Total</span>
                  <span className="text-orange-600"><DualPrice usd={totalPrice} /></span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 mt-4">
                  <p className="text-xs text-gray-600 text-center">
                    {selectedPaymentMethod === 'khalti'
                      ? '🇳🇵 Payment via Khalti (NPR)'
                      : selectedPaymentMethod === 'paypal'
                      ? 'Payment processed via PayPal'
                      : selectedPaymentMethod === 'stripe'
                      ? 'Payment processed via Stripe'
                      : 'Choose a payment method to continue'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingCheckout;