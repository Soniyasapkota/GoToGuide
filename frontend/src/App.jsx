import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import GetStarted from './pages/GetStarted';
import Register from './pages/Register';
import Login from './pages/Login';
import VerifyEmail from './pages/VerifyEmail';
import PendingVerification from './pages/PendingVerification';
import TouristDashboard from './pages/TouristDashboard';
import GuideDashboard from './pages/GuideDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './pages/LandingPage';

// Tour Components
import TourList from './components/tourist/TourList';
import TourDetail from './components/tourist/TourDetail';
import CreateTour from './components/guide/CreateTour';
import MyTours from './components/guide/MyTours';
import EditTour from './components/guide/EditTour';

import AdminTourVerification from './components/admin/AdminTourVerification';

// Profile Pages
import TouristProfile from './pages/TouristProfile';
import GuideProfile from './pages/GuideProfile';
import AdminProfile from './pages/AdminProfile';

// NEW: Public Guide Profile & Messages
import PublicGuideProfile from './pages/PublicGuideProfile';


function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/get-started" element={<GetStarted />} />
          <Route path="/register/:role" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />

          {/* Tour Routes - Public for viewing */}
          <Route path="/tours" element={<TourList />} />
          <Route path="/tours/:tourId" element={<TourDetail />} />

          {/* NEW: Public Guide Profile - Tourists can view */}
          <Route
            path="/guide/public/:guideId"
            element={
              <ProtectedRoute role="TOURIST">
                <PublicGuideProfile />
              </ProtectedRoute>
            }
          />

         

          {/* Protected: Guide Pending Verification */}
          <Route
            path="/pending-verification"
            element={
              <ProtectedRoute role="GUIDE" requiresEmailVerified>
                <PendingVerification />
              </ProtectedRoute>
            }
          />
          
          {/* Protected: Tourist Routes */}
          <Route
            path="/tourist/dashboard"
            element={
              <ProtectedRoute role="TOURIST">
                <TouristDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tourist/profile"
            element={
              <ProtectedRoute role="TOURIST">
                <TouristProfile />
              </ProtectedRoute>
            }
          />
          
          {/* Protected: Guide Routes */}
          <Route
            path="/guide/dashboard"
            element={
              <ProtectedRoute role="GUIDE">
                <GuideDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/guide/create-tour"
            element={
              <ProtectedRoute role="GUIDE">
                <CreateTour />
              </ProtectedRoute>
            }
          />

          <Route
            path="/guide/my-tours"
            element={
              <ProtectedRoute role="GUIDE">
                <MyTours />
              </ProtectedRoute>
            }
          />

          <Route
            path="/guide/tours/edit/:tourId"
            element={
              <ProtectedRoute role="GUIDE">
                <EditTour />
              </ProtectedRoute>
            }
          />

          <Route
            path="/guide/profile"
            element={
              <ProtectedRoute role="GUIDE">
                <GuideProfile />
              </ProtectedRoute>
            }
          />
          
          {/* Protected: Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tours"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminTourVerification />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminProfile />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;