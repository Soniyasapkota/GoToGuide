import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, User, Mail, Lock, Phone, ArrowLeft, Shield, Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const { role } = useParams();
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const userRole = role?.toUpperCase() || 'TOURIST';
  const isGuide = userRole === 'GUIDE';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password))
      newErrors.password = 'Password must contain uppercase, lowercase, and a number';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (formData.phone && !/^\d{10,15}$/.test(formData.phone)) newErrors.phone = 'Phone must be 10–15 digits';
    if (!acceptedTerms) newErrors.terms = 'You must accept the Terms of Service and Privacy Policy';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      await register({ name: formData.name, email: formData.email, password: formData.password, phone: formData.phone || null, role: userRole });
      navigate('/login', { state: { message: 'Registration successful! Please check your email to verify your account.', email: formData.email } });
    } catch (error) {
      // Catch backend validation errors (e.g. duplicate email) and surface inline
      const data = error.response?.data;
      if (data?.errors && Array.isArray(data.errors)) {
        const fieldErrors = {};
        data.errors.forEach(({ field, message }) => {
          fieldErrors[field] = message;
        });
        setErrors(fieldErrors);
      }
      // toast is already shown by AuthContext.register for other errors
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field) =>
    `w-full pl-12 pr-4 py-4 border-2 ${errors[field] ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'} rounded-2xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-gray-900 placeholder-gray-400`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 flex items-center justify-center py-12 px-4">
      {/* ── Full-page loading overlay with spinner ── */}
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-14 h-14 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-700 font-semibold">Creating your account…</p>
          </div>
        </div>
      )}

      <div className="absolute inset-0 opacity-40 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2Y5NzMxNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')]" />

      <div className="max-w-md w-full relative z-10">
        <div className="text-center mb-10">
          <Link to="/" className="inline-block group">
            <div className="relative inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-600 to-amber-600 rounded-3xl mb-6 shadow-xl group-hover:shadow-2xl transition-all transform group-hover:scale-110">
              {isGuide ? <Shield className="w-10 h-10 text-white" /> : <MapPin className="w-10 h-10 text-white" />}
            </div>
          </Link>
          <h2 className="text-4xl font-extrabold text-gray-900 mb-3">Register as {isGuide ? 'Guide' : 'Tourist'}</h2>
          <p className="text-lg text-gray-600">Join GoToGuide and start your adventure</p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-10 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Name */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="text" name="name" value={formData.name} onChange={handleChange}
                  className={inputClass('name')} placeholder="John Doe" />
              </div>
              {errors.name && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.name}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="email" name="email" value={formData.email} onChange={handleChange}
                  className={inputClass('email')} placeholder="you@example.com" />
              </div>
              {errors.email && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.email}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Phone <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange}
                  className={inputClass('phone')} placeholder="9841234567" />
              </div>
              {errors.phone && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.phone}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password}
                  onChange={handleChange} maxLength={128}
                  className={`w-full pl-12 pr-12 py-4 border-2 ${errors.password ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'} rounded-2xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-gray-900 placeholder-gray-400`}
                  placeholder="Min 8 chars, upper, lower & number" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type={showConfirm ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword}
                  onChange={handleChange} maxLength={128}
                  className={`w-full pl-12 pr-12 py-4 border-2 ${errors.confirmPassword ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'} rounded-2xl focus:ring-4 focus:ring-orange-100 focus:border-orange-500 focus:bg-white transition-all text-gray-900 placeholder-gray-400`}
                  placeholder="••••••••" />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.confirmPassword}</p>}
            </div>

            {/* Guide notice */}
            {isGuide && (
              <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl p-4 flex items-start gap-3">
                <Shield className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-orange-800">
                  <strong>Note:</strong> Your guide account will require admin approval after email verification. You'll need to submit your license and ID documents.
                </p>
              </div>
            )}

            {/* Terms checkbox */}
            <div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={acceptedTerms} onChange={e => { setAcceptedTerms(e.target.checked); if (errors.terms) setErrors({ ...errors, terms: '' }); }}
                  className="mt-1 w-4 h-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 flex-shrink-0" />
                <span className="text-sm text-gray-700">
                  I have read and agree to the{' '}
                  <Link to="/terms" target="_blank" className="text-orange-600 font-semibold hover:underline">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" target="_blank" className="text-orange-600 font-semibold hover:underline">Privacy Policy</Link>
                  . I confirm I am at least 18 years old.
                </span>
              </label>
              {errors.terms && <p className="mt-1.5 text-sm text-red-600 font-medium">{errors.terms}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-4 rounded-2xl font-bold text-lg transition-all transform hover:scale-[1.02] shadow-lg disabled:cursor-not-allowed">
              {loading ? (
                <span className="flex items-center justify-center gap-3">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating Account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <div className="mt-8 text-center space-y-3">
            <Link to="/get-started" className="inline-flex items-center text-gray-600 hover:text-orange-600 font-medium transition-colors">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to role selection
            </Link>
            <div>
              <span className="text-gray-600">Already have an account? </span>
              <Link to="/login" className="text-orange-600 hover:text-orange-700 font-bold hover:underline underline-offset-2">Sign In</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;