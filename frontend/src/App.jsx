import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';


import GetStarted from './pages/GetStarted';
import Register from './pages/Register';
import Login from './pages/Login';
import VerifyEmail from './pages/VerifyEmail';
import PendingVerification from './pages/PendingVerification';
import TouristDashboard from './pages/TouristDashboard';
import GuideDashboard from './pages/GuideDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './pages/LandingPage';
import TripPlanner from './pages/TripPlanner';
import MyTrips from './pages/MyTrips';


import KhaltiCallback from './pages/KhaltiCallback';
// Tour Components
import TourList from './components/tourist/TourList';
import TourDetail from './components/tourist/TourDetail';
import TouristMessages from './components/tourist/TouristMessages';
import CreateTour from './components/guide/CreateTour';
import MyTours from './components/guide/MyTours';
import EditTour from './components/guide/EditTour';
import AdminTourVerification from './components/admin/AdminTourVerification';

// Profile Pages
import TouristProfile from './pages/TouristProfile';
import GuideProfile from './pages/GuideProfile';
import AdminProfile from './pages/AdminProfile';

// Public Guide Profile & Messages
import PublicGuideProfile from './pages/PublicGuideProfile';
import RealTimeMessagesPage from './pages/RealTimeMessagesPage';
import GuideMessageRequests from './pages/GuideMessageRequests';

import BookingCheckout from './components/tourist/BookingCheckout';
import TouristBookings from './pages/TouristBookings';
import GuideBookings from './pages/GuideBookings';
import GuideEarnings from './pages/GuideEarnings';
import AdminRevenue from './pages/AdminRevenue';


import GuideReviews from './pages/GuideReviews';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Termsofservice from './pages/Termsofservice';
import Privacypolicy from './pages/Privacypolicy';

// Budget Components
import BudgetDashboard from './components/budget/BudgetDashboard';
import BudgetDetail from './components/budget/BudgetDetail';
import AddExpense from './components/budget/AddExpense';
import CreateBudget from './components/budget/CreateBudget';

import TouristRefunds from './pages/TouristRefunds';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Toaster position="top-right" />
          <Routes>
            {/* ═══════════════════════════════════════ */}
            {/* PUBLIC ROUTES                           */}
            {/* ═══════════════════════════════════════ */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/get-started" element={<GetStarted />} />
            <Route path="/register/:role" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/terms" element={<Termsofservice />} />
            <Route path="/privacy" element={<Privacypolicy />} />

            {/* Tour Routes - Public */}
            <Route path="/tours" element={<TourList />} />
            <Route path="/tours/:tourId" element={<TourDetail />} />

            {/* ═══════════════════════════════════════ */}
            {/* MESSAGING ROUTES                        */}
            {/* ═══════════════════════════════════════ */}

            {/* Tourist conversation list */}
            <Route
              path="/messages"
              element={
                <ProtectedRoute role="TOURIST">
                  <TouristMessages />
                </ProtectedRoute>
              }
            />

            {/* Individual chat — shared by both tourist and guide */}
            <Route
              path="/messages/:userId"
              element={
                <ProtectedRoute>
                  <RealTimeMessagesPage />
                </ProtectedRoute>
              }
            />

            {/* Guide request inbox */}
            <Route
              path="/guide/message-requests"
              element={
                <ProtectedRoute role="GUIDE">
                  <GuideMessageRequests />
                </ProtectedRoute>
              }
            />

            {/* Legacy redirect — old route /tourist/messages → new /messages */}
            <Route
              path="/tourist/messages"
              element={<Navigate to="/messages" replace />}
            />

            {/* Public Guide Profile */}
            <Route
              path="/guide/public/:guideId"
              element={
                <ProtectedRoute role="TOURIST">
                  <PublicGuideProfile />
                </ProtectedRoute>
              }
            />

            {/* Guide Pending Verification */}
            <Route
              path="/pending-verification"
              element={
                <ProtectedRoute role="GUIDE" requiresEmailVerified>
                  <PendingVerification />
                </ProtectedRoute>
              }
            />

            {/* ═══════════════════════════════════════ */}
            {/* TOURIST ROUTES                          */}
            {/* ═══════════════════════════════════════ */}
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

            <Route
              path="/tours/:tourId/book"
              element={
                <ProtectedRoute role="TOURIST">
                  <BookingCheckout />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tourist/bookings"
              element={
                <ProtectedRoute role="TOURIST">
                  <TouristBookings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/trip-planner"
              element={
                <ProtectedRoute role="TOURIST">
                  <TripPlanner />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tourist/my-trips"
              element={
                <ProtectedRoute role="TOURIST">
                  <MyTrips />
                </ProtectedRoute>
              }
            />

            {/* ═══════════════════════════════════════ */}
            {/* GUIDE ROUTES                            */}
            {/* ═══════════════════════════════════════ */}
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

            <Route
              path="/guide/bookings"
              element={
                <ProtectedRoute role="GUIDE">
                  <GuideBookings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/guide/earnings"
              element={
                <ProtectedRoute role="GUIDE">
                  <GuideEarnings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/guide/reviews"
              element={
                <ProtectedRoute role="GUIDE">
                  <GuideReviews />
                </ProtectedRoute>
              }
            />

            {/* ═══════════════════════════════════════ */}
            {/* ADMIN ROUTES                            */}
            {/* ═══════════════════════════════════════ */}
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

            <Route
              path="/admin/revenue"
              element={
                <ProtectedRoute role="ADMIN">
                  <AdminRevenue />
                </ProtectedRoute>
              }
            />

            {/* ═══════════════════════════════════════ */}
            {/* BUDGET ROUTES                           */}
            {/* ═══════════════════════════════════════ */}
            <Route
              path="/budgets"
              element={
                <ProtectedRoute role="TOURIST">
                  <BudgetDashboard/>
                </ProtectedRoute>
              }
            />

            <Route
              path="/budgets/create"
              element={
                <ProtectedRoute role="TOURIST">
                  <CreateBudget />
                </ProtectedRoute>
              }
            />

            <Route
              path="/budgets/:budgetId"
              element={
                <ProtectedRoute role="TOURIST">
                  <BudgetDetail />
                </ProtectedRoute>
              }
            />

            <Route
              path="/budgets/:budgetId/add-expense"
              element={
                <ProtectedRoute role="TOURIST">
                  <AddExpense />
                </ProtectedRoute>
              }
            />

            <Route
              path="/payment/khalti/callback"
              element={
                <ProtectedRoute role="TOURIST">
                  <KhaltiCallback />
                </ProtectedRoute>
              }
            />
            <Route
            path="/tourist/refunds"
            element={
              <ProtectedRoute role="TOURIST">
                <TouristRefunds />
              </ProtectedRoute>
            }
          />

            {/* ═══════════════════════════════════════ */}
            {/* FALLBACK                                */}
            {/* ═══════════════════════════════════════ */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;