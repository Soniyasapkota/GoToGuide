import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Check, X, Clock, Users } from 'lucide-react';
import axios from '../../config/axiosConfig';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const BuddyRequests = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('received'); // received, sent
  const [requests, setRequests] = useState({ received: [], sent: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/travel-buddy/buddy-requests');
      setRequests(response.data.data);
    } catch (error) {
      console.error('Fetch requests error:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId) => {
    try {
      await axios.put(`/api/travel-buddy/buddy-request/${requestId}/accept`);
      toast.success('Buddy request accepted!');
      fetchRequests();
    } catch (error) {
      console.error('Accept error:', error);
      toast.error('Failed to accept request');
    }
  };

  const handleReject = async (requestId) => {
    try {
      await axios.put(`/api/travel-buddy/buddy-request/${requestId}/reject`);
      toast.success('Request rejected');
      fetchRequests();
    } catch (error) {
      console.error('Reject error:', error);
      toast.error('Failed to reject request');
    }
  };

  const RequestCard = ({ request, type }) => {
    const person = type === 'received' ? request.sender : request.receiver;
    
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-all">
        <div className="flex items-start space-x-4">
          {/* Profile Image */}
          <div className="flex-shrink-0">
            {person.profileImage ? (
              <img
                src={person.profileImage}
                alt={person.name}
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white text-xl font-bold">
                {person.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-1">{person.name}</h3>
            {person.bio && (
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{person.bio}</p>
            )}
            
            {request.message && (
              <div className="bg-gray-50 rounded-lg p-3 mb-3">
                <p className="text-sm text-gray-700 italic">"{request.message}"</p>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                {new Date(request.createdAt).toLocaleDateString()}
              </span>

              {/* Status Badge */}
              {request.status === 'PENDING' && type === 'sent' && (
                <span className="bg-yellow-100 text-yellow-700 text-xs px-3 py-1 rounded-full flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  Pending
                </span>
              )}
              {request.status === 'ACCEPTED' && (
                <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full flex items-center">
                  <Check className="w-3 h-3 mr-1" />
                  Accepted
                </span>
              )}
              {request.status === 'REJECTED' && (
                <span className="bg-red-100 text-red-700 text-xs px-3 py-1 rounded-full flex items-center">
                  <X className="w-3 h-3 mr-1" />
                  Rejected
                </span>
              )}
            </div>

            {/* Action Buttons (for received pending) */}
            {type === 'received' && request.status === 'PENDING' && (
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => navigate(`/travel-buddy/profile/${person.id}`)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold transition-colors text-sm"
                >
                  View Profile
                </button>
                <button
                  onClick={() => handleAccept(request.id)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold transition-colors text-sm"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleReject(request.id)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-semibold transition-colors text-sm"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={() => navigate('/travel-buddy')}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </button>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Buddy Requests</h1>
            <p className="text-gray-600">Manage your travel buddy connections</p>
          </div>

          {/* Tabs */}
          <div className="flex space-x-2 bg-white p-2 rounded-xl shadow-sm mb-6">
            <button
              onClick={() => setActiveTab('received')}
              className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'received'
                  ? 'bg-orange-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Received ({requests.received.length})
            </button>
            <button
              onClick={() => setActiveTab('sent')}
              className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === 'sent'
                  ? 'bg-orange-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Sent ({requests.sent.length})
            </button>
          </div>

          {/* Content */}
          <div className="space-y-4">
            {activeTab === 'received' && (
              <>
                {requests.received.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                    <UserPlus className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">No Requests Yet</h3>
                    <p className="text-gray-600 mb-6">
                      You haven't received any buddy requests yet
                    </p>
                    <button
                      onClick={() => navigate('/travel-buddy')}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                    >
                      Find Travel Buddies
                    </button>
                  </div>
                ) : (
                  requests.received.map(request => (
                    <RequestCard key={request.id} request={request} type="received" />
                  ))
                )}
              </>
            )}

            {activeTab === 'sent' && (
              <>
                {requests.sent.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                    <Users className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">No Sent Requests</h3>
                    <p className="text-gray-600 mb-6">
                      You haven't sent any buddy requests yet
                    </p>
                    <button
                      onClick={() => navigate('/travel-buddy')}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                    >
                      Find Travel Buddies
                    </button>
                  </div>
                ) : (
                  requests.sent.map(request => (
                    <RequestCard key={request.id} request={request} type="sent" />
                  ))
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default BuddyRequests;