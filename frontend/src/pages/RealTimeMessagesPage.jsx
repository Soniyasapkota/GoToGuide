import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  MapPin, 
  LogOut, 
  Send, 
  ArrowLeft,
  User,
  Navigation,
  Globe,
  MessageCircle,
  Loader,
  Radio,
  CheckCircle,
  XCircle
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

const RealTimeMessagesPage = () => {
  const { userId } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const {
    isConnected,
    newMessage,
    setNewMessage,
    typingUser,
    liveLocation,
    sendMessage: sendSocketMessage,
    startTyping,
    stopTyping,
    shareLocation: shareSocketLocation,
    startLiveTracking,
    updateLiveLocation,
    stopLiveTracking
  } = useSocket();

  const [messages, setMessages] = useState([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [partner, setPartner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [isLiveTracking, setIsLiveTracking] = useState(false);
  const [trackingInterval, setTrackingInterval] = useState(null);

  useEffect(() => {
    if (userId) {
      checkAccess();
      fetchConversation();
    }
  }, [userId]);

  // Handle new messages from Socket.io
  useEffect(() => {
    if (newMessage && newMessage.receiverId === user.id) {
      setMessages(prev => [...prev, newMessage]);
      scrollToBottom();
      setNewMessage(null);
      
      // Play notification sound (optional)
      playNotificationSound();
    }
  }, [newMessage]);

  // Handle live location updates
  useEffect(() => {
    if (liveLocation) {
      // Update map or show notification
      toast.success('Guide location updated');
    }
  }, [liveLocation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const playNotificationSound = () => {
    try {
      const audio = new Audio('/notification.mp3');
      audio.play();
    } catch (e) {
      console.log('Could not play sound');
    }
  };

  const checkAccess = async () => {
    try {
      const response = await axios.get(`/api/messages/check-access/${userId}`);
      const { hasAccess: access, requestStatus: status } = response.data.data;
      setHasAccess(access);
      setRequestStatus(status);
    } catch (error) {
      console.error('Check access error:', error);
    }
  };

  const fetchConversation = async () => {
    try {
      const response = await axios.get(`/api/messages/conversation/${userId}`);
      const msgs = response.data.data.messages || [];
      setMessages(msgs);

      if (msgs.length > 0) {
        const partnerData = msgs[0].sender.id === user.id 
          ? msgs[0].receiver 
          : msgs[0].sender;
        setPartner(partnerData);
      } else {
        setPartner({
          name: location.state?.guideName || 'User',
          id: userId
        });
      }

      await axios.put(`/api/messages/read/${userId}`);
    } catch (error) {
      console.error('Failed to fetch conversation:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessageText.trim()) {
      toast.error('Please enter a message');
      return;
    }

    if (!hasAccess) {
      toast.error('You need to send a message request first');
      return;
    }

    setSending(true);
    try {
      const response = await axios.post('/api/messages', {
        receiverId: userId,
        content: newMessageText
      });

      const savedMessage = response.data.data.message;

      // Send via Socket.io for real-time delivery
      sendSocketMessage(userId, savedMessage);

      // Add to local messages
      setMessages(prev => [...prev, savedMessage]);
      setNewMessageText('');
      stopTyping(userId);
      toast.success('Message sent!');
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleTyping = (e) => {
    setNewMessageText(e.target.value);

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Start typing indicator
    if (hasAccess) {
      startTyping(userId, user.name);
    }

    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(userId);
    }, 2000);
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          const locationData = {
            lat: latitude,
            lng: longitude,
            timestamp: new Date().toISOString()
          };

          // Save to database
          await axios.post('/api/messages/share-location', {
            recipientId: userId,
            location: locationData
          });
          
          // Send via Socket.io
          shareSocketLocation(userId, locationData);

          toast.success('Location shared!');
          await fetchConversation();
        } catch (error) {
          console.error('Failed to share location:', error);
          toast.error('Failed to share location');
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast.error('Unable to get your location');
      }
    );
  };

  const handleStartLiveTracking = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    setIsLiveTracking(true);
    startLiveTracking(userId, user.id);
    toast.success('Live location tracking started');

    // Update location every 5 seconds
    const interval = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const locationData = {
            userId: user.id,
            userName: user.name,
            lat: latitude,
            lng: longitude,
            accuracy,
            timestamp: new Date().toISOString()
          };

          updateLiveLocation(userId, locationData);
        },
        (error) => {
          console.error('Location error:', error);
          handleStopLiveTracking();
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    }, 5000);

    setTrackingInterval(interval);
  };

  const handleStopLiveTracking = () => {
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }

    setIsLiveTracking(false);
    stopLiveTracking(userId, user.id);
    toast.success('Live location tracking stopped');
  };

  const handleSendRequest = async () => {
    try {
      await axios.post('/api/messages/request', {
        guideId: userId,
        message: 'Hello! I would like to chat with you about your tours.'
      });

      toast.success('Message request sent! Waiting for guide approval.');
      setRequestStatus('PENDING');
    } catch (error) {
      console.error('Send request error:', error);
      toast.error(error.response?.data?.message || 'Failed to send request');
    }
  };

  const renderMessage = (message) => {
    const isOwn = message.senderId === user.id;
    
    let isLocation = false;
    let locationData = null;
    
    try {
      const parsed = JSON.parse(message.content);
      if (parsed.type === 'location') {
        isLocation = true;
        locationData = parsed;
      }
    } catch (e) {
      // Regular message
    }

    if (isLocation) {
      return (
        <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
          <div className={`max-w-xs lg:max-w-md ${isOwn ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-900'} rounded-lg p-4`}>
            <div className="flex items-center space-x-2 mb-2">
              <Navigation className="w-4 h-4" />
              <span className="font-semibold text-sm">Location Shared</span>
            </div>
            <p className="text-xs mb-3 opacity-80">
              {new Date(locationData.timestamp).toLocaleString()}
            </p>
            <a
              href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center space-x-2 ${isOwn ? 'bg-white/20 hover:bg-white/30' : 'bg-blue-600 hover:bg-blue-700'} px-3 py-2 rounded-lg text-sm font-semibold transition-colors`}
            >
              <Globe className="w-4 h-4" />
              <span className={isOwn ? 'text-white' : 'text-white'}>View on Map</span>
            </a>
          </div>
        </div>
      );
    }

    return (
      <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
        <div className={`max-w-xs lg:max-w-md ${isOwn ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-900'} rounded-lg p-3`}>
          <p className="text-sm">{message.content}</p>
          <p className="text-xs mt-1 opacity-70">
            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Show message request UI if no access
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2">
              <MapPin className="w-8 h-8 text-orange-600" />
              <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
            </Link>
            <button onClick={logout} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
              <LogOut className="w-5 h-5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <div className="max-w-2xl mx-auto px-4 py-16">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <MessageCircle className="w-20 h-20 mx-auto text-orange-600 mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Send Message Request</h2>
            <p className="text-gray-600 mb-8">
              You need to send a message request to {partner?.name || 'this guide'} before you can start chatting.
            </p>

            {requestStatus === 'PENDING' ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <Clock className="w-12 h-12 mx-auto text-yellow-600 mb-4" />
                <p className="text-yellow-800 font-semibold mb-2">Request Pending</p>
                <p className="text-yellow-700 text-sm">
                  Waiting for the guide to accept your message request
                </p>
              </div>
            ) : (
              <button
                onClick={handleSendRequest}
                className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl font-semibold transition-colors inline-flex items-center space-x-2"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Send Message Request</span>
              </button>
            )}

            <button
              onClick={() => navigate(-1)}
              className="mt-6 text-orange-600 hover:text-orange-700 font-semibold"
            >
              ← Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>
          
          <div className="flex items-center space-x-4">
            {isConnected ? (
              <div className="flex items-center space-x-2 text-green-600 text-sm">
                <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
                <span>Connected</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 text-red-600 text-sm">
                <div className="w-2 h-2 bg-red-600 rounded-full" />
                <span>Disconnected</span>
              </div>
            )}
            <button onClick={logout} className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
              <LogOut className="w-5 h-5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pt-6">
        <button onClick={() => navigate(-1)} className="flex items-center text-orange-600 hover:text-orange-700 font-semibold transition-colors">
          <ArrowLeft className="w-5 h-5 mr-1" />
          Back
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden" style={{ height: 'calc(100vh - 300px)' }}>
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  {partner?.profileImage ? (
                    <img src={partner.profileImage} alt={partner.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h2 className="font-bold">{partner?.name || 'Loading...'}</h2>
                  <p className="text-xs text-orange-100">{partner?.role || ''}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {isLiveTracking ? (
                  <button onClick={handleStopLiveTracking} className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg font-semibold transition-colors">
                    <Radio className="w-4 h-4" />
                    <span className="hidden sm:inline">Stop Tracking</span>
                  </button>
                ) : (
                  <button onClick={handleStartLiveTracking} className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-semibold transition-colors">
                    <Radio className="w-4 h-4" />
                    <span className="hidden sm:inline">Live Track</span>
                  </button>
                )}
                <button onClick={handleShareLocation} className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-semibold transition-colors">
                  <Navigation className="w-4 h-4" />
                  <span className="hidden sm:inline">Share</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ maxHeight: 'calc(100vh - 450px)' }}>
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                <>
                  {messages.map(renderMessage)}
                  {typingUser && (
                    <div className="flex justify-start mb-4">
                      <div className="bg-gray-200 text-gray-900 rounded-lg p-3">
                        <div className="flex items-center space-x-2">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                          <span className="text-xs text-gray-600">{typingUser} is typing...</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            <div className="border-t border-gray-200 p-4 bg-gray-50">
              <form onSubmit={handleSendMessage} className="flex space-x-2">
                <input
                  type="text"
                  value={newMessageText}
                  onChange={handleTyping}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  disabled={!isConnected}
                />
                <button
                  type="submit"
                  disabled={sending || !newMessageText.trim() || !isConnected}
                  className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-xl font-semibold transition-colors flex items-center space-x-2"
                >
                  {sending ? (
                    <Loader className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealTimeMessagesPage;