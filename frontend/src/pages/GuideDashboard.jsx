import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MapPin, LogOut, Plus, Calendar, DollarSign, Users, TrendingUp, CheckCircle, MessageCircle, Bell } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import axios from '../config/axiosConfig';

const GuideDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { newMessageRequest } = useSocket();
  const [unreadRequests, setUnreadRequests] = useState(0);

  useEffect(() => {
    fetchUnreadRequests();
  }, []);

  useEffect(() => {
    if (newMessageRequest) {
      setUnreadRequests(prev => prev + 1);
    }
  }, [newMessageRequest]);

  const fetchUnreadRequests = async () => {
    try {
      const response = await axios.get('/api/messages/requests/pending');
      setUnreadRequests(response.data.data.requests.length);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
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
          </div>
          
          <nav className="hidden md:flex items-center space-x-6">
            <button onClick={() => navigate('/guide/my-tours')} className="text-gray-600 hover:text-orange-600">My Tours</button>
            <button onClick={() => navigate('/guide/bookings')} className="text-gray-600 hover:text-orange-600">Bookings</button>
            
            {/* Message Requests with Badge */}
            <button 
              onClick={() => navigate('/guide/message-requests')} 
              className="text-gray-600 hover:text-orange-600 relative"
            >
              <div className="flex items-center space-x-1">
                <MessageCircle className="w-5 h-5" />
                <span>Messages</span>
                {unreadRequests > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadRequests}
                  </span>
                )}
              </div>
            </button>
            
            <button onClick={() => navigate('/guide/earnings')} className="text-gray-600 hover:text-orange-600">Earnings</button>
            <button onClick={() => navigate('/guide/profile')} className="text-gray-600 hover:text-orange-600">Profile</button>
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
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold">
                  Welcome, Guide {user?.name}! 🎒
                </h1>
                <div className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full">
                  <CheckCircle className="w-4 h-4 mr-1" />
                  <span className="text-sm font-semibold">Verified</span>
                </div>
              </div>
              <p className="text-orange-100 text-lg">
                You're all set to share your expertise with travelers
              </p>
            </div>
            <button 
              onClick={() => navigate('/guide/create-tour')}
              className="hidden md:flex items-center space-x-2 bg-white hover:bg-orange-50 text-orange-600 px-6 py-3 rounded-xl font-semibold transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Create New Tour</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <MapPin className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Active Tours</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">0</div>
            <div className="text-gray-600 text-sm">Pending Bookings</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">$0</div>
            <div className="text-gray-600 text-sm">Total Earnings</div>
          </div>

          <div 
            onClick={() => navigate('/guide/message-requests')}
            className="bg-white rounded-xl shadow-sm p-6 cursor-pointer hover:shadow-lg transition-shadow relative"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-purple-600" />
              </div>
              {unreadRequests > 0 && (
                <span className="absolute top-4 right-4 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                  {unreadRequests}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">{unreadRequests}</div>
            <div className="text-gray-600 text-sm">Pending Requests</div>
          </div>
        </div>

        {/* Create Tour CTA */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 text-center">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Plus className="w-10 h-10 text-orange-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Ready to Create Your First Tour?
            </h2>
            <p className="text-gray-600 mb-6">
              Start sharing your expertise by creating amazing tour experiences for travelers from around the world.
            </p>
            <button 
              onClick={() => navigate('/guide/create-tour')}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors inline-flex items-center"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Your First Tour
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* My Tours */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">My Tours</h3>
              <button 
                onClick={() => navigate('/guide/my-tours')}
                className="text-orange-600 hover:text-orange-700 font-semibold text-sm"
              >
                View All →
              </button>
            </div>
            <div className="text-center py-12 text-gray-500">
              <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium mb-1">No tours yet</p>
              <p className="text-sm">Create your first tour to get started!</p>
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Recent Bookings</h3>
              <button 
                onClick={() => navigate('/guide/bookings')}
                className="text-orange-600 hover:text-orange-700 font-semibold text-sm"
              >
                View All →
              </button>
            </div>
            <div className="text-center py-12 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium mb-1">No bookings yet</p>
              <p className="text-sm">Bookings will appear here once tourists book your tours</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button 
                onClick={() => navigate('/guide/create-tour')}
                className="w-full text-left px-4 py-3 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg font-medium transition-colors flex items-center"
              >
                <Plus className="w-5 h-5 mr-3" />
                Create New Tour
              </button>
              <button 
                onClick={() => navigate('/guide/message-requests')}
                className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition-colors flex items-center"
              >
                <MessageCircle className="w-5 h-5 mr-3" />
                View Message Requests
                {unreadRequests > 0 && (
                  <span className="ml-auto bg-purple-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                    {unreadRequests}
                  </span>
                )}
              </button>
              <button 
                onClick={() => navigate('/guide/bookings')}
                className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors flex items-center"
              >
                <Calendar className="w-5 h-5 mr-3" />
                Manage Bookings
              </button>
              <button 
                onClick={() => navigate('/guide/earnings')}
                className="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg font-medium transition-colors flex items-center"
              >
                <DollarSign className="w-5 h-5 mr-3" />
                View Earnings
              </button>
              <button 
                onClick={() => navigate('/guide/profile')}
                className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg font-medium transition-colors flex items-center"
              >
                <Users className="w-5 h-5 mr-3" />
                Update Profile
              </button>
            </div>
          </div>

          {/* Performance */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Performance</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Tours</p>
                  <p className="text-2xl font-bold text-gray-900">0</p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-orange-600" />
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Completed Tours</p>
                  <p className="text-2xl font-bold text-gray-900">0</p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Happy Customers</p>
                  <p className="text-2xl font-bold text-gray-900">0</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuideDashboard;