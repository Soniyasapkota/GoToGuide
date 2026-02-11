
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { 
  Calendar, Users, DollarSign, CreditCard, Check, AlertCircle, 
  ArrowLeft, Wallet, Globe 
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

// Stripe Payment Form Component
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
        payment_method: {
          card: elements.getElement(CardElement)
        }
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
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          Card Details
        </label>
        <div className="bg-white rounded-lg p-4 border border-gray-300">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#424770',
                  '::placeholder': { color: '#aab7c4' }
                },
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
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            Processing...
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5 mr-2" />
            Pay ${parseFloat(booking.totalAmount).toFixed(2)}
          </>
        )}
      </button>
    </div>
  );
};

// PayPal Payment Form Component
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
              console.log('Creating PayPal order for booking:', booking.id);
              const response = await axios.post('/api/bookings/create-paypal-order', {
                bookingId: booking.id
              });
              console.log('✅ PayPal Order ID:', response.data.data.orderId);
              return response.data.data.orderId;
            } catch (error) {
              console.error('❌ Failed to create order:', error.response?.data);
              toast.error(error.response?.data?.message || 'Failed to initialize payment');
              throw error;
            }
          }}
          onApprove={async (data) => {
            console.log('PayPal payment approved:', data.orderID);
            setProcessing(true);
            try {
              const response = await axios.post('/api/bookings/verify-paypal-payment', {
                orderId: data.orderID,
                bookingReference: booking.bookingReference
              });
              console.log('✅ Payment verified:', response.data);
              toast.success('Payment successful!');
              onSuccess();
            } catch (error) {
              console.error('❌ Verification failed:', error.response?.data);
              toast.error('Payment verification failed');
              setProcessing(false);
            }
          }}
          onError={(err) => {
            console.error('❌ PayPal Button Error:', err);
            toast.error('Payment failed');  // ✅ Fixed
            setProcessing(false);
          }}
          onCancel={() => {
            console.log('Payment cancelled by user');
            toast('Payment cancelled');  // ✅ Fixed - just use toast() not toast.info()
            setProcessing(false);
          }}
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

const BookingCheckout = () => {
  const navigate = useNavigate();
  const { tourId } = useParams();
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  
  const [step, setStep] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const [booking, setBooking] = useState(null);
  const [stripeClientSecret, setStripeClientSecret] = useState(null);

  const [formData, setFormData] = useState({
    availabilityId: '',
    numberOfPeople: 1,
    startDate: '',
    specialRequests: ''
  });

  useEffect(() => {
    fetchTour();
  }, [tourId]);

  const fetchTour = async () => {
    try {
      const response = await axios.get(`/api/tours/${tourId}`);
      setTour(response.data.data.tour);
    } catch (error) {
      console.error('Failed to fetch tour:', error);
      toast.error('Failed to load tour');
      navigate('/tours');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToPayment = (e) => {
    e.preventDefault();

    if (!formData.availabilityId || !formData.startDate) {
      toast.error('Please select availability and date');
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
      paymentMethod: method
    });

    const { booking: newBooking, payment } = response.data.data;
    setBooking(newBooking);

    if (method === 'stripe') {
      setStripeClientSecret(payment.clientSecret);
      setStep(3);
    } else if (method === 'paypal') {
      setStep(3);
    }

  } catch (error) {
    console.error('Create booking error:', error);
    toast.error(error.response?.data?.message || 'Failed to create booking');
  } finally {
    setCreating(false);
  }
};

// Add cleanup when user leaves without paying
useEffect(() => {
  return () => {
    // Cleanup abandoned booking when component unmounts
    if (booking && booking.status === 'PENDING' && booking.paymentStatus === 'PENDING') {
      axios.delete(`/api/bookings/${booking.id}/abandon`).catch(err => {
        console.error('Failed to cleanup booking:', err);
      });
    }
  };
}, [booking]);

  const handlePaymentSuccess = () => {
    navigate('/tourist/bookings', { 
      state: { message: 'Booking confirmed successfully!' } 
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
        <button
          onClick={() => step === 1 ? navigate(-1) : setStep(step - 1)}
          className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </button>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              step >= 1 ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              {step > 1 ? <Check className="w-6 h-6" /> : '1'}
            </div>
            <div className="w-24 h-1 bg-gray-300 mx-2">
              <div className={`h-full transition-all bg-orange-600`} 
                   style={{ width: step >= 2 ? '100%' : '0%' }} />
            </div>
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              step >= 2 ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              {step > 2 ? <Check className="w-6 h-6" /> : '2'}
            </div>
            <div className="w-24 h-1 bg-gray-300 mx-2">
              <div className={`h-full transition-all bg-orange-600`}
                   style={{ width: step >= 3 ? '100%' : '0%' }} />
            </div>
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              step >= 3 ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              3
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h1 className="text-2xl font-bold text-gray-900 mb-6">
                {step === 1 ? 'Booking Details' : step === 2 ? 'Select Payment Method' : 'Complete Payment'}
              </h1>

              {/* Step 1: Booking Details */}
              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Select Availability Slot *
                    </label>
                    <select
                      value={formData.availabilityId}
                      onChange={(e) => {
                        const avail = tour.availability.find(a => a.id === e.target.value);
                        setFormData({
                          ...formData,
                          availabilityId: e.target.value,
                          startDate: avail ? new Date(avail.startDate).toISOString().split('T')[0] : ''
                        });
                      }}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      required
                    >
                      <option value="">Choose a date...</option>
                      {tour.availability?.map((slot) => {
                        const booked = slot.bookings?.filter(b => b.status !== 'CANCELLED')
                          .reduce((sum, b) => sum + b.numberOfPeople, 0) || 0;
                        const available = slot.maxBookings - booked;

                        return (
                          <option key={slot.id} value={slot.id} disabled={available <= 0}>
                            {new Date(slot.startDate).toLocaleDateString('en-US', { 
                              month: 'long', day: 'numeric', year: 'numeric' 
                            })} - {new Date(slot.endDate).toLocaleDateString('en-US', { 
                              month: 'long', day: 'numeric', year: 'numeric' 
                            })} ({available} spots left)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Users className="w-4 h-4 inline mr-1" />
                      Number of People *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={tour.maxGroupSize}
                      value={formData.numberOfPeople}
                      onChange={(e) => setFormData({ ...formData, numberOfPeople: parseInt(e.target.value )|| 1 })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Special Requests (Optional)
                    </label>
                    <textarea
                      value={formData.specialRequests}
                      onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      placeholder="Any dietary restrictions, accessibility needs, etc."
                    />
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm text-blue-900">
                        <p className="font-semibold mb-1">Cancellation Policy:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Cancel 2+ days before: Full refund</li>
                          <li>Cancel 1-2 days before: 50% refund</li>
                          <li>Cancel &lt;24 hours: No refund</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleContinueToPayment}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-xl font-bold transition-colors"
                  >
                    Continue to Payment
                  </button>
                </div>
              )}

              {/* Step 2: Payment Method Selection */}
              {step === 2 && (
                <div className="space-y-4">
                  <p className="text-gray-600 mb-6">
                    Choose your preferred payment method
                  </p>

                  {/* PayPal Option */}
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
                          <p className="text-sm text-gray-600">
                            Pay with PayPal balance or linked cards
                          </p>
                          <p className="text-xs text-blue-600 font-semibold mt-1">
                            💰 ${totalPrice.toFixed(2)} USD (Instant & Secure)
                          </p>
                        </div>
                      </div>
                      {creating && selectedPaymentMethod === 'paypal' && (
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </button>

                  {/* Stripe Option */}
                  <button
                    onClick={() => handlePaymentMethodSelect('stripe')}
                    disabled={creating && selectedPaymentMethod === 'stripe'}
                    className="w-full border-2 border-gray-200 hover:border-purple-500 rounded-xl p-6 text-left transition-all group disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                          <CreditCard className="w-8 h-8 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Credit/Debit Card</h3>
                          <p className="text-sm text-gray-600">
                            Pay with Visa, Mastercard, or American Express
                          </p>
                          <p className="text-xs text-purple-600 font-semibold mt-1">
                            💳 ${totalPrice.toFixed(2)} USD (Secure Payment)
                          </p>
                        </div>
                      </div>
                      {creating && selectedPaymentMethod === 'stripe' && (
                        <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </button>

                  <div className="bg-gray-50 rounded-lg p-4 mt-6">
                    <div className="flex items-start">
                      <Globe className="w-5 h-5 text-gray-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm text-gray-700">
                        <p className="font-semibold mb-1">Secure Payment</p>
                        <p>All transactions are encrypted and secure. Your payment information is never stored.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Payment Forms */}
              {step === 3 && selectedPaymentMethod === 'stripe' && (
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
                  "client-id": import.meta.env.VITE_PAYPAL_CLIENT_ID,
                  currency: "USD"
                }}>
                  <PayPalPaymentForm 
                    booking={booking}
                    onSuccess={handlePaymentSuccess}
                  />
                </PayPalScriptProvider>
              )}
            </div>
          </div>

          {/* Order Summary */}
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

                {formData.availabilityId && (
                  <div className="text-sm text-gray-600">
                    <p className="font-semibold">Selected Date:</p>
                    <p>{new Date(formData.startDate).toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric'
                    })}</p>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    ${parseFloat(tour.price).toFixed(2)} × {formData.numberOfPeople} person(s)
                  </span>
                  <span className="font-semibold">${totalPrice.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t">
                  <span>Total (USD)</span>
                  <span className="text-orange-600">${totalPrice.toFixed(2)}</span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 mt-4">
                  <p className="text-xs text-gray-600 text-center">
                    {selectedPaymentMethod === 'paypal' 
                      ? 'Payment processed securely via PayPal'
                      : selectedPaymentMethod === 'stripe'
                      ? 'Payment processed securely via Stripe'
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