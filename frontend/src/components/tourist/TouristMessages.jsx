import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Search } from 'lucide-react';
import Layout from '../layout/Layout';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';

const TouristMessages = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      const response = await axios.get('/api/messages/conversations');
      const convs = response.data.data.conversations;
      
      // Transform the data
      const formattedConvs = convs.map(conv => ({
        id: conv.partner.id,
        partner: conv.partner,
        lastMessage: {
          content: conv.lastMessage.content,
          createdAt: conv.lastMessage.createdAt,
          isOwn: conv.lastMessage.senderId === conv.lastMessage.sender.id
        },
        unreadCount: conv.unreadCount
      }));
      
      setConversations(formattedConvs);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const truncateMessage = (text) => {
    try {
      const parsed = JSON.parse(text);
      if (parsed.type === 'location') {
        return '📍 Shared location';
      }
    } catch (e) {
      // Regular message
    }
    return text;
  };

  const filteredConversations = conversations.filter(conv =>
    conv.partner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Messages</h1>

          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Conversations List */}
          {filteredConversations.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <MessageCircle className="w-20 h-20 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                {searchQuery ? 'No conversations found' : 'No messages yet'}
              </h3>
              <p className="text-gray-600 mb-8">
                {searchQuery
                  ? 'Try searching with a different name'
                  : 'Start chatting with guides to see conversations here'}
              </p>
              {!searchQuery && (
                <button
                  onClick={() => navigate('/tours')}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                >
                  Browse Tours
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden divide-y divide-gray-100">
              {filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => navigate(`/messages/${conv.id}`)}
                  className="w-full px-6 py-5 hover:bg-orange-50 transition-colors text-left"
                >
                  <div className="flex items-start space-x-4">
                    {/* Profile Image */}
                    <div className="relative flex-shrink-0">
                      {conv.partner.profileImage ? (
                        <img
                          src={conv.partner.profileImage}
                          alt={conv.partner.name}
                          className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold text-xl border-2 border-gray-200">
                          {conv.partner.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {/* Unread Badge */}
                      {conv.unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[24px] h-6 flex items-center justify-center px-1.5 border-2 border-white">
                          {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                        </div>
                      )}
                    </div>

                    {/* Message Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className={`font-bold text-lg ${
                            conv.unreadCount > 0 ? 'text-orange-600' : 'text-gray-900'
                          }`}>
                            {conv.partner.name}
                          </p>
                          <p className="text-sm text-gray-500 capitalize">
                            {conv.partner.role.toLowerCase()}
                          </p>
                        </div>
                        <span className="text-sm text-gray-500">
                          {formatTime(conv.lastMessage.createdAt)}
                        </span>
                      </div>
                      <p className={`text-sm line-clamp-2 ${
                        conv.unreadCount > 0 ? 'text-gray-900 font-semibold' : 'text-gray-600'
                      }`}>
                        {conv.lastMessage.isOwn && (
                          <span className="text-gray-400 font-normal">You: </span>
                        )}
                        {truncateMessage(conv.lastMessage.content)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default TouristMessages;