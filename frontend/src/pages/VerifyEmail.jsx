import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from '../config/axiosConfig';
import { MapPin, CheckCircle, XCircle, Loader } from 'lucide-react';

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');
  const [isGuide, setIsGuide] = useState(false);

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        console.log('🔍 Verifying email with token:', token);
        console.log('🔍 Making request to:', `/api/auth/verify-email/${token}`);
        
        const response = await axios.get(`/api/auth/verify-email/${token}`);
        
        console.log('✅ Verification response:', response.data);
        
        setStatus('success');
        setMessage(response.data.message);
        setIsGuide(response.data.data.requiresGuideVerification);
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login', { 
            state: { 
              message: 'Email verified! You can now sign in.' 
            } 
          });
        }, 3000);
      } catch (error) {
        console.error('❌ Verification error:', error);
        console.error('❌ Error response:', error.response?.data);
        console.error('❌ Error status:', error.response?.status);
        
        setStatus('error');
        setMessage(error.response?.data?.message || 'Email verification failed');
      }
    };

    if (token) {
      console.log('🚀 Starting email verification...');
      verifyEmail();
    } else {
      console.error('❌ No token found in URL');
      setStatus('error');
      setMessage('No verification token provided');
    }
  }, [token, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center w-16 h-16 bg-orange-600 rounded-2xl mb-4">
            <MapPin className="w-8 h-8 text-white" />
          </Link>
          <h2 className="text-3xl font-bold text-gray-900">Email Verification</h2>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          {status === 'verifying' && (
            <>
              <div className="w-16 h-16 mx-auto mb-6">
                <Loader className="w-16 h-16 text-orange-600 animate-spin" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Verifying your email...
              </h3>
              <p className="text-gray-600">Please wait while we verify your email address.</p>
              <p className="text-xs text-gray-400 mt-4">Token: {token?.substring(0, 10)}...</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-16 h-16 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Email Verified Successfully!
              </h3>
              <p className="text-gray-600 mb-6">{message}</p>
              
              {isGuide && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
                  <p className="text-sm text-orange-800">
                    <strong>Next Step:</strong> Your guide account will be reviewed by our admin team. You'll receive an email once approved.
                  </p>
                </div>
              )}

              <p className="text-sm text-gray-500">
                Redirecting to login page...
              </p>
              <Link 
                to="/login" 
                className="inline-block mt-4 text-orange-600 hover:text-orange-700 font-semibold"
              >
                Go to Login Now
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Verification Failed
              </h3>
              <p className="text-gray-600 mb-6">{message}</p>
              
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <p className="text-xs text-gray-600">
                  <strong>Debug Info:</strong><br/>
                  Check browser console (F12) for details
                </p>
              </div>
              
              <div className="space-y-3">
                <Link 
                  to="/login" 
                  className="block w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-semibold transition-colors"
                >
                  Back to Login
                </Link>
                <Link 
                  to="/get-started" 
                  className="block w-full border border-gray-300 hover:border-gray-400 text-gray-700 py-3 rounded-xl font-semibold transition-colors"
                >
                  Register Again
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;