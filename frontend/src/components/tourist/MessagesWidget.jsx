import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, User } from 'lucide-react';
import axios from '../../config/axiosConfig';

const MessagesWidget = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchConversations, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchConversations = async () => {
    try {
      const response = await axios.get('/api/messages/conversations');
      const convs = response.data.data.conversations;
      
      // Transform the data to match the expected format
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

  const truncateMessage = (text, maxLength = 50) => {
    // Handle location messages
    try {
      const parsed = JSON.parse(text);
      if (parsed.type === 'location') {
        return '📍 Shared location';
      }
    } catch (e) {
      // Regular message
    }
    
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <div className="flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageCircle className="w-5 h-5" />
            <h2 className="text-xl font-bold">Messages</h2>
          </div>
          {conversations.length > 0 && (
            <button
              onClick={() => navigate('/tourist/messages')}
              className="text-sm font-semibold hover:underline"
            >
              View All
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="text-center py-12 px-4">
            <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-2">No messages yet</p>
            <p className="text-sm text-gray-400">
              Start chatting with guides to see conversations here
            </p>
          </div>
        ) : (
          conversations.slice(0, 5).map((conv) => (
            <button
              key={conv.id}
              onClick={() => navigate(`/messages/${conv.id}`)}
              className="w-full px-6 py-4 hover:bg-orange-50 transition-colors text-left"
            >
              <div className="flex items-start space-x-3">
                {/* Profile Image */}
                <div className="relative flex-shrink-0">
                  {conv.partner.profileImage ? (
                    <img
                      src={conv.partner.profileImage}
                      alt={conv.partner.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold border-2 border-gray-200">
                      {conv.partner.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {/* Unread Badge */}
                  {conv.unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1 border-2 border-white">
                      {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                    </div>
                  )}
                </div>

                {/* Message Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className={`font-semibold text-gray-900 truncate ${
                      conv.unreadCount > 0 ? 'text-orange-600' : ''
                    }`}>
                      {conv.partner.name}
                    </p>
                    <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                      {formatTime(conv.lastMessage.createdAt)}
                    </span>
                  </div>
                  <p className={`text-sm truncate ${
                    conv.unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-600'
                  }`}>
                    {conv.lastMessage.isOwn && (
                      <span className="text-gray-400">You: </span>
                    )}
                    {truncateMessage(conv.lastMessage.content)}
                  </p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {conversations.length > 5 && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={() => navigate('/tourist/messages')}
            className="w-full text-center text-orange-600 font-semibold hover:text-orange-700 transition-colors"
          >
            View All Messages ({conversations.length})
          </button>
        </div>
      )}
    </div>
  );
};

export default MessagesWidget;