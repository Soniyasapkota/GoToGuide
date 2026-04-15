import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, Mail, Lock, AlertCircle, CheckCircle, Eye, EyeOff, Clock, Ban } from 'lucide-react';
import toast from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user, resendVerification } = useAuth();

  const [formData, setFormData] = useState({ email: location.state?.email || '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // These stay visible persistently — not toasts
  const [lockoutInfo, setLockoutInfo] = useState(null);
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [lockTimer, setLockTimer] = useState(null);

  // Inline error banner for wrong credentials (not toast — stays visible)
  const [credentialError, setCredentialError] = useState('');

  const successMessage = location.state?.message;

  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN') navigate('/admin/dashboard');
      else if (user.role === 'GUIDE') navigate(user.isGuideVerified ? '/guide/dashboard' : '/pending-verification');
      else navigate('/tourist/dashboard');
    }
  }, [user, navigate]);

  // Countdown timer for lockout banner
  useEffect(() => {
    if (!lockoutInfo?.lockedUntil) return;
    const tick = setInterval(() => {
      const left = Math.ceil((new Date(lockoutInfo.lockedUntil) - new Date()) / 60000);
      if (left <= 0) { setLockoutInfo(null); clearInterval(tick); }
      else setLockTimer(left);
    }, 10000);
    setLockTimer(lockoutInfo.minutesLeft);
    return () => clearInterval(tick);
  }, [lockoutInfo]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear field-level errors and credential banner on edit
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
    if (credentialError) setCredentialError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Reset all error state before a new attempt
    setCredentialError('');
    setErrors({});

    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }

    setLoading(true);
    try {
      const userData = await login(formData.email, formData.password);
      if (userData.role === 'ADMIN') navigate('/admin/dashboard');
      else if (userData.role === 'GUIDE') navigate(userData.isGuideVerified ? '/guide/dashboard' : '/pending-verification');
      else navigate('/tourist/dashboard');
    } catch (error) {
      const data = error.response?.data;

      // ── Backend validation errors (400 from loginValidation middleware) ──
      // Shape: { status:'error', message:'Validation failed', errors:[{field,message}] }
      if (data?.errors && Array.isArray(data.errors)) {
        const fieldErrors = {};
        data.errors.forEach(({ field, message }) => {
          fieldErrors[field] = message;
        });
        setErrors(fieldErrors);
        // Also set a top-level banner if there are no field-specific errors mapped
        if (Object.keys(fieldErrors).length === 0) {
          setCredentialError(data.message || 'Please check your inputs and try again.');
        }

      } else if (data?.requiresEmailVerification) {
        setShowResend(true);
        setResendEmail(formData.email);

      } else if (data?.requiresGuideVerification) {
        navigate('/pending-verification');

      } else if (data?.isSuspended) {
        setIsSuspended(true);
        setSuspendReason(data.suspendReason || '');

      } else if (data?.isLocked) {
        setLockoutInfo({ minutesLeft: data.minutesLeft, lockedUntil: data.lockedUntil });

      } else if (data?.attemptsLeft !== undefined) {
        // Wrong password with remaining attempts — show inline banner (not toast,
        // so it stays on screen and is clearly visible)
        const left = data.attemptsLeft;
        if (left === 0) {
          setCredentialError('Too many failed attempts. Account locked for 30 minutes. Check your email.');
        } else {
          setCredentialError(
            `Incorrect email or password — ${left} attempt${left !== 1 ? 's' : ''} remaining before your account is locked.`
          );
        }

      } else {
        // Generic wrong password / network / server error
        const msg = data?.message || 'Incorrect email or password. Please try again.';
        setCredentialError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 flex items-center justify-center py-12 px-4">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2Y5NzMxNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-40" />

      <div className="max-w-md w-full relative z-10">
        <div className="text-center mb-10">
          <Link to="/" className="inline-block group">
            <div className="relative inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-600 to-amber-600 rounded-3xl mb-6 shadow-xl group-hover:shadow-2xl transition-all transform group-hover:scale-110">
              <MapPin className="w-10 h-10 text-white" />
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-4 border-white" />
            </div>
          </Link>
          <h2 className="text-4xl font-extrabold text-gray-900 mb-3">Welcome Back</h2>
          <p className="text-lg text-gray-600">Sign in to your GoToGuide account</p>
        </div>

        {/* Success message (e.g. after registration) */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border-2 border-green-200 rounded-2xl p-4 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-800">{successMessage}</p>
          </div>
        )}

        {/* ── Credential error banner (wrong email/password) ── */}
        {credentialError && (
          <div className="mb-6 bg-red-50 border-2 border-red-300 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800 font-medium">{credentialError}</p>
          </div>
        )}

        {/* Suspended banner — stays on screen */}
        {isSuspended && (
          <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <Ban className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-900 mb-1">Account Suspended</p>
                {suspendReason && <p className="text-sm text-red-700 mb-2">Reason: {suspendReason}</p>}
                <p className="text-sm text-red-700">
                  To appeal, email{' '}
                  <a href="mailto:support@gotoguide.com" className="font-semibold underline">support@gotoguide.com</a>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Locked banner — stays on screen */}
        {lockoutInfo && (
          <div className="mb-6 bg-amber-50 border-2 border-amber-200 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <Clock className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-900 mb-1">Account Temporarily Locked</p>
                <p className="text-sm text-amber-800">
                  Too many failed attempts. Try again in{' '}
                  <strong>{lockTimer || lockoutInfo.minutesLeft} minute{(lockTimer || lockoutInfo.minutesLeft) !== 1 ? 's' : ''}</strong>.
                </p>
                <p className="text-xs text-amber-600 mt-1">A security notification has been sent to your email.</p>
              </div>
            </div>
          </div>
        )}

        {/* Email verification resend */}
        {showResend && (
          <div className="mb-6 bg-orange-50 border-2 border-orange-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-orange-800 mb-2">Please verify your email before logging in.</p>
              <button
                onClick={async () => {
                  try { await resendVerification(resendEmail); setShowResend(false); } catch {}
                }}
                className="text-sm text-orange-700 font-bold underline underline-offset-2">
                Resend verification email
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-2xl p-10 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Email */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="email" name="email" value={formData.email} onChange={handleChange}
                  className={`w-full pl-12 pr-4 py-4 border-2 ${errors.email ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'} rounded-2xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all`}
                  placeholder="you@example.com" />
              </div>
              {errors.email && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.email}</p>}
            </div>

            {/* Password with eye toggle */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password}
                  onChange={handleChange} maxLength={128}
                  className={`w-full pl-12 pr-12 py-4 border-2 ${errors.password ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'} rounded-2xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all`}
                  placeholder="••••••••" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.password}</p>}
            </div>

            <div className="text-right">
              <Link to="/forgot-password" className="text-sm text-orange-600 hover:text-orange-700 font-semibold hover:underline underline-offset-2">
                Forgot password?
              </Link>
            </div>

            <button type="submit" disabled={loading || !!lockoutInfo || isSuspended}
              className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-4 rounded-2xl font-bold text-lg transition-all transform hover:scale-[1.02] shadow-lg disabled:cursor-not-allowed">
              {loading ? (
                <span className="flex items-center justify-center gap-3">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing In...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <span className="text-gray-600">Don't have an account? </span>
            <Link to="/get-started" className="text-orange-600 hover:text-orange-700 font-bold hover:underline underline-offset-2">
              Get Started
            </Link>
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-orange-600 hover:underline font-medium">Terms of Service</Link>
          {' '}and{' '}
          <Link to="/privacy" className="text-orange-600 hover:underline font-medium">Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;