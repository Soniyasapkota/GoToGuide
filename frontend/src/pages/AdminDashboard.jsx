import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom'; 
import { MapPin, LogOut, Users, Shield, CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import AdminTourVerification from '../components/admin/AdminTourVerification';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate(); 
  const [activeTab, setActiveTab] = useState('guides');
  const [pendingGuides, setPendingGuides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'guides') {
      fetchPendingGuides();
    }
  }, [activeTab]);

  const fetchPendingGuides = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/admin/guides/pending');
      setPendingGuides(response.data.data.guides);
    } catch (error) {
      console.error('Failed to fetch pending guides:', error);
      toast.error('Failed to load pending guides');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (guideId) => {
    if (!confirm('Are you sure you want to approve this guide?')) return;
    
    try {
      await axios.put(`/api/admin/guides/${guideId}/approve`);
      toast.success('Guide approved successfully!');
      fetchPendingGuides();
    } catch (error) {
      console.error('Failed to approve guide:', error);
      toast.error('Failed to approve guide');
    }
  };

  const handleReject = async (guideId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      await axios.put(`/api/admin/guides/${guideId}/reject`, { reason });
      toast.success('Guide rejected');
      fetchPendingGuides();
    } catch (error) {
      console.error('Failed to reject guide:', error);
      toast.error('Failed to reject guide');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
            <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">ADMIN</span>
          </div>
          
          <nav className="hidden md:flex items-center space-x-6">
            <button
              onClick={() => setActiveTab('guides')}
              className={`font-semibold transition-colors ${
                activeTab === 'guides' ? 'text-orange-600' : 'text-gray-600 hover:text-orange-600'
              }`}
            >
              Guides
            </button>
            <button
              onClick={() => setActiveTab('tours')}
              className={`font-semibold transition-colors ${
                activeTab === 'tours' ? 'text-orange-600' : 'text-gray-600 hover:text-orange-600'
              }`}
            >
              Tours
            </button>
            <button className="text-gray-600 hover:text-orange-600">Users</button>
            <button onClick={() => navigate('/admin/profile')} className="text-gray-600 hover:text-orange-600">Profile</button>
          </nav>

          <button
            onClick={logout}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-2xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
              <p className="text-red-100 text-lg">
                {activeTab === 'guides' ? 'Manage guides and verify their credentials' : 'Review and approve tour submissions'}
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <Shield className="w-12 h-12" />
              </div>
            </div>
          </div>
        </div>

        {/* Conditional Content Based on Active Tab */}
        {activeTab === 'guides' ? (
          <>
            {/* Quick Stats */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">{pendingGuides.length}</div>
                <div className="text-gray-600 text-sm">Pending Guides</div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
                <div className="text-gray-600 text-sm">Approved Guides</div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
                <div className="text-gray-600 text-sm">Total Tourists</div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
                <div className="text-gray-600 text-sm">Active Tours</div>
              </div>
            </div>

            {/* Pending Guide Verifications */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Pending Guide Verifications</h2>
                {pendingGuides.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-semibold">
                    {pendingGuides.length} pending
                  </span>
                )}
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading pending guides...</p>
                </div>
              ) : pendingGuides.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="font-medium mb-1">No pending verifications</p>
                  <p className="text-sm">All guide applications have been processed</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingGuides.map((guide) => (
                    <div key={guide.id} className="border border-gray-200 rounded-xl p-6 hover:border-orange-300 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                              <Users className="w-6 h-6 text-orange-600" />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">{guide.name}</h3>
                              <p className="text-sm text-gray-600">{guide.email}</p>
                            </div>
                          </div>
                          
                          <div className="grid md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className="text-sm text-gray-600 mb-1">Phone</p>
                              <p className="font-medium text-gray-900">{guide.phone || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600 mb-1">Registration Date</p>
                              <p className="font-medium text-gray-900">
                                {new Date(guide.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600 mb-1">Email Verified</p>
                              <p className="font-medium text-gray-900">
                                {guide.isEmailVerified ? (
                                  <span className="text-green-600 flex items-center">
                                    <CheckCircle className="w-4 h-4 mr-1" /> Yes
                                  </span>
                                ) : (
                                  <span className="text-red-600 flex items-center">
                                    <XCircle className="w-4 h-4 mr-1" /> No
                                  </span>
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600 mb-1">Documents</p>
                              <p className="font-medium text-gray-900">
                                {guide.guideDocuments && guide.guideDocuments.length > 0 ? (
                                  <span className="text-blue-600">{guide.guideDocuments.length} submitted</span>
                                ) : (
                                  <span className="text-orange-600">Not submitted yet</span>
                                )}
                              </p>
                            </div>
                          </div>

                          {guide.guideDocuments && guide.guideDocuments.length > 0 && (
                            <div className="bg-gray-50 rounded-lg p-4 mb-4">
                              <p className="text-sm font-semibold text-gray-700 mb-3">Submitted Documents:</p>
                              <div className="space-y-2">
                                {guide.guideDocuments.map((docStr, index) => {
                                  try {
                                    const doc = JSON.parse(docStr);
                                    return (
                                      <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                                        <div className="flex-1">
                                          <p className="text-sm font-medium text-gray-900 capitalize">
                                            {doc.type === 'idProof' ? 'ID Proof' : doc.type}
                                          </p>
                                          {doc.number && (
                                            <p className="text-xs text-gray-600">Number: {doc.number}</p>
                                          )}
                                          {doc.details && (
                                            <p className="text-xs text-gray-600">{doc.details}</p>
                                          )}
                                          <p className="text-xs text-gray-500">
                                            Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                                          </p>
                                        </div>
                                        <a
                                          href={doc.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            const fullUrl = doc.url.startsWith('http') 
                                              ? doc.url 
                                              : `http://localhost:4000${doc.url}`;
                                            window.open(fullUrl, '_blank');
                                          }}
                                          className="ml-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center cursor-pointer"
                                        >
                                          <Eye className="w-4 h-4 mr-1" />
                                          View
                                        </a>
                                      </div>
                                    );
                                  } catch (error) {
                                    return (
                                      <div key={index} className="flex items-start p-3 bg-white rounded-lg border border-gray-200">
                                        <span className="text-orange-600 mr-2">•</span>
                                        <span className="text-sm text-gray-700">{docStr}</span>
                                      </div>
                                    );
                                  }
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-3 mt-4">
                        <button
                          onClick={() => handleApprove(guide.id)}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center"
                          disabled={!guide.guideDocuments || guide.guideDocuments.length === 0}
                        >
                          <CheckCircle className="w-5 h-5 mr-2" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(guide.id)}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center"
                        >
                          <XCircle className="w-5 h-5 mr-2" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Tour Verification Tab */
          <AdminTourVerification />
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;