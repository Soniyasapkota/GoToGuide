import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, role, requiresEmailVerified = true }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    // Redirect based on user role
    if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'GUIDE') {
      if (!user.isGuideVerified) return <Navigate to="/pending-verification" replace />;
      return <Navigate to="/guide/dashboard" replace />;
    }
    if (user.role === 'TOURIST') return <Navigate to="/tourist/dashboard" replace />;
  }

  if (requiresEmailVerified && !user.isEmailVerified) {
    return <Navigate to="/login" replace />;
  }

  // Guide-specific checks
  if (user.role === 'GUIDE' && !user.isGuideVerified && window.location.pathname !== '/pending-verification') {
    return <Navigate to="/pending-verification" replace />;
  }

  return children;
};

export default ProtectedRoute;