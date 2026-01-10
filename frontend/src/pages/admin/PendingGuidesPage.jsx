import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, Mail, Phone, Calendar, FileText, 
  CheckCircle, XCircle, Eye, LogOut, Menu,
  Home, Users as UsersIcon
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';

const PendingGuidesPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    fetchPendingGuides();
  }, []);

  const fetchPendingGuides = async () => {
    try {
      setLoading(true);
      const response = await adminService.getPendingGuides();
      setGuides(response.data.guides);
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to fetch pending guides'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (guideId) => {
    setProcessingId(guideId);
    try {
      await adminService.approveGuide(guideId);
      setAlert({
        type: 'success',
        message: 'Guide approved successfully!'
      });
      fetchPendingGuides(); // Refresh list
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to approve guide'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setAlert({
        type: 'error',
        message: 'Please provide a reason for rejection'
      });
      return;
    }

    setProcessingId(selectedGuide.id);
    try {
      await adminService.rejectGuide(selectedGuide.id, rejectReason);
      setAlert({
        type: 'success',
        message: 'Guide rejected'
      });
      setShowRejectModal(false);
      setRejectReason('');
      fetchPendingGuides(); // Refresh list
    } catch (error) {
      setAlert({
        type: 'error',
        message: 'Failed to reject guide'
      });
    } finally {
      setProcessingId(null);
      setSelectedGuide(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={`bg-gray-900 text-white transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-8">
            {sidebarOpen && <span className="text-xl font-bold">GoToGuide Admin</span>}
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-800 rounded">
              <Menu size={24} />
            </button>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => navigate('/admin/dashboard')}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <Home size={20} />
              {sidebarOpen && <span>Dashboard</span>}
            </button>

            <button
              className="w-full flex items-center gap-3 p-3 rounded-lg bg-blue-600 transition-colors"
            >
              <UsersIcon size={20} />
              {sidebarOpen && <span>Pending Guides</span>}
            </button>

            <button
              onClick={() => navigate('/admin/all-guides')}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <UsersIcon size={20} />
              {sidebarOpen && <span>All Guides</span>}
            </button>
          </nav>
        </div>

        <div className="absolute bottom-0 w-full p-4 border-t border-gray-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-red-600 transition-colors"
          >
            <LogOut size={20} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="px-8 py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Pending Guide Verifications</h1>
              <p className="text-gray-600">Review and approve guide registration requests</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="font-semibold text-gray-900">{user?.name}</div>
                <div className="text-sm text-gray-600">{user?.email}</div>
              </div>
              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                {user?.name?.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-8">
          {alert && (
            <Alert
              type={alert.type}
              message={alert.message}
              onClose={() => setAlert(null)}
            />
          )}

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : guides.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <UsersIcon className="mx-auto mb-4 text-gray-400" size={64} />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Pending Guides</h3>
              <p className="text-gray-600">All guide verification requests have been processed.</p>
            </div>
          ) : (
            <div className="grid gap-6">
              {guides.map((guide) => (
                <div key={guide.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl">
                          {guide.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">{guide.name}</h3>
                          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Mail size={16} />
                              {guide.email}
                            </div>
                            {guide.phone && (
                              <div className="flex items-center gap-1">
                                <Phone size={16} />
                                {guide.phone}
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <Calendar size={16} />
                              {new Date(guide.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {guide.isEmailVerified ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full">
                            Email Verified
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-sm rounded-full">
                            Email Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Documents Section */}
                    {guide.guideDocuments && guide.guideDocuments.length > 0 && (
                      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <FileText size={18} />
                          Submitted Documents
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {guide.guideDocuments.map((doc, index) => (
                            <a
                              key={index}
                              href={doc}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200"
                            >
                              Document {index + 1}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button
                        onClick={() => navigate(`/admin/guides/${guide.id}`)}
                        variant="outline"
                        className="flex-1"
                      >
                        <Eye size={18} />
                        View Details
                      </Button>
                      <Button
                        onClick={() => handleApprove(guide.id)}
                        variant="success"
                        disabled={processingId === guide.id}
                        loading={processingId === guide.id}
                        className="flex-1"
                      >
                        <CheckCircle size={18} />
                        Approve
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedGuide(guide);
                          setShowRejectModal(true);
                        }}
                        variant="danger"
                        disabled={processingId === guide.id}
                        className="flex-1"
                      >
                        <XCircle size={18} />
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Reject Guide Application</h3>
            <p className="text-gray-600 mb-4">
              Please provide a reason for rejecting <strong>{selectedGuide?.name}</strong>'s application.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
              rows="4"
            />
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedGuide(null);
                  setRejectReason('');
                }}
                variant="secondary"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleReject}
                variant="danger"
                loading={processingId === selectedGuide?.id}
                disabled={processingId === selectedGuide?.id || !rejectReason.trim()}
                className="flex-1"
              >
                Reject Guide
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingGuidesPage;