import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  MapPin, 
  LogOut, 
  MessageCircle,
  User,
  Mail,
  Phone,
  CheckCircle,
  XCircle,
  Clock,
  Inbox,
  Send
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

const GuideMessageRequests = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { newMessageRequest, setNewMessageRequest } = useSocket();
  
  const [pendingRequests, setPendingRequests] = useState([]);
  const [acceptedRequests, setAcceptedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    fetchRequests();
  }, []);

  // Handle new requests from Socket.io
  useEffect(() => {
    if (newMessageRequest) {
      toast.info('New message request received!');
      setPendingRequests(prev => [newMessageRequest.request, ...prev]);
      setNewMessageRequest(null);
    }
  }, [newMessageRequest]);

  const fetchRequests = async () => {
    try {
      // Fetch pending requests
      const pendingResponse = await axios.get('/api/messages/requests/pending');
      setPendingRequests(pendingResponse.data.data.requests || []);

      // Fetch accepted requests
      const acceptedResponse = await axios.get('/api/messages/requests/accepted');
      setAcceptedRequests(acceptedResponse.data.data.requests || []);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
      toast.error('Failed to load message requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId, touristId) => {
    try {
      await axios.put(`/api/messages/request/${requestId}/accept`);
      toast.success('Request accepted! You can now chat.');
      
      // Move request from pending to accepted
      const acceptedRequest = pendingRequests.find(r => r.id === requestId);
      if (acceptedRequest) {
        setPendingRequests(prev => prev.filter(r => r.id !== requestId));
        setAcceptedRequests(prev => [{...acceptedRequest, status: 'ACCEPTED'}, ...prev]);
      }
      
      // Navigate to chat
      navigate(`/messages/${touristId}`);
    } catch (error) {
      console.error('Accept request error:', error);
      toast.error('Failed to accept request');
    }
  };

  const handleReject = async (requestId) => {
    if (!confirm('Are you sure you want to reject this message request?')) return;

    try {
      await axios.put(`/api/messages/request/${requestId}/reject`);
      toast.success('Request rejected');
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (error) {
      console.error('Reject request error:', error);
      toast.error('Failed to reject request');
    }
  };

  const handleOpenChat = (touristId) => {
    navigate(`/messages/${touristId}`);
  };

  const renderRequest = (request, isPending = true) => (
    <div
      key={request.id}
      className="border border-gray-200 rounded-xl p-6 hover:border-orange-300 transition-colors"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center overflow-hidden">
            {request.tourist.profileImage ? (
              <img
                src={request.tourist.profileImage}
                alt={request.tourist.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-orange-600" />
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {request.tourist.name}
            </h3>
            <p className="text-sm text-gray-600 flex items-center mt-1">
              <Clock className="w-3 h-3 mr-1" />
              {new Date(request.createdAt).toLocaleDateString()} at{' '}
              {new Date(request.createdAt).toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
          </div>
        </div>

        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${
          isPending 
            ? 'bg-yellow-100 text-yellow-700' 
            : 'bg-green-100 text-green-700'
        }`}>
          {isPending ? 'Pending' : 'Accepted'}
        </div>
      </div>

      {/* Tourist Info */}
      <div className="grid md:grid-cols-2 gap-4 mb-4 bg-gray-50 rounded-lg p-4">
        <div className="flex items-center space-x-2 text-sm">
          <Mail className="w-4 h-4 text-gray-400" />
          <span className="text-gray-700">{request.tourist.email}</span>
        </div>
        {request.tourist.phone && (
          <div className="flex items-center space-x-2 text-sm">
            <Phone className="w-4 h-4 text-gray-400" />
            <span className="text-gray-700">{request.tourist.phone}</span>
          </div>
        )}
      </div>

      {/* Message */}
      {request.message && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-sm text-gray-700 italic">
            "{request.message}"
          </p>
        </div>
      )}

      {/* Actions */}
      {isPending ? (
        <div className="flex gap-3">
          <button
            onClick={() => handleAccept(request.id, request.touristId)}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
          >
            <CheckCircle className="w-5 h-5" />
            <span>Accept & Chat</span>
          </button>
          <button
            onClick={() => handleReject(request.id)}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
          >
            <XCircle className="w-5 h-5" />
            <span>Reject</span>
          </button>
        </div>
      ) : (
        <button
          onClick={() => handleOpenChat(request.touristId)}
          className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2"
        >
          <Send className="w-5 h-5" />
          <span>Open Chat</span>
        </button>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/guide/dashboard" className="text-gray-600 hover:text-orange-600">Dashboard</Link>
            <Link to="/guide/my-tours" className="text-gray-600 hover:text-orange-600">My Tours</Link>
            <Link to="/guide/message-requests" className="text-orange-600 font-semibold">Messages</Link>
            <Link to="/guide/profile" className="text-gray-600 hover:text-orange-600">Profile</Link>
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-8 py-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Message Requests</h1>
                <p className="text-orange-100">
                  Manage incoming message requests from tourists
                </p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <MessageCircle className="w-8 h-8" />
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab('pending')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'pending'
                    ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                Pending ({pendingRequests.length})
              </button>
              <button
                onClick={() => setActiveTab('accepted')}
                className={`flex-1 px-6 py-4 font-semibold transition-colors ${
                  activeTab === 'accepted'
                    ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                Accepted ({acceptedRequests.length})
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-8">
            {activeTab === 'pending' ? (
              pendingRequests.length === 0 ? (
                <div className="text-center py-12">
                  <Inbox className="w-20 h-20 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No Pending Requests</h3>
                  <p className="text-gray-600">
                    You don't have any pending message requests at the moment.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingRequests.map((request) => renderRequest(request, true))}
                </div>
              )
            ) : (
              acceptedRequests.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-20 h-20 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No Accepted Requests</h3>
                  <p className="text-gray-600">
                    Accepted requests will appear here for easy access to your conversations.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {acceptedRequests.map((request) => renderRequest(request, false))}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuideMessageRequests;