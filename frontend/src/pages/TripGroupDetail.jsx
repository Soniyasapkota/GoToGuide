import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  ArrowLeft, Users, MapPin, Calendar, DollarSign, Send,
  MoreVertical, UserPlus, UserMinus, Settings, Trash2,
  MessageCircle, Clock, CheckCircle, XCircle
} from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import toast from 'react-hot-toast';

const TripGroupDetail = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const messagesEndRef = useRef(null);
  const [group, setGroup] = useState(null);
  const [userMembership, setUserMembership] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // chat, members, details
  const [typingUsers, setTypingUsers] = useState(new Set());

  useEffect(() => {
    fetchGroupDetails();
  }, [groupId]);

  useEffect(() => {
    if (!socket || !groupId) return;

    // Join group room
    socket.emit('group:join', groupId);

    // Listen for new messages
    socket.on('group:message:new', handleNewMessage);
    socket.on('group:typing', handleTyping);
    socket.on('group:stop-typing', handleStopTyping);
    socket.on('group:member:joined', handleMemberJoined);
    socket.on('group:member:left', handleMemberLeft);

    return () => {
      socket.emit('group:leave', groupId);
      socket.off('group:message:new', handleNewMessage);
      socket.off('group:typing', handleTyping);
      socket.off('group:stop-typing', handleStopTyping);
      socket.off('group:member:joined', handleMemberJoined);
      socket.off('group:member:left', handleMemberLeft);
    };
  }, [socket, groupId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchGroupDetails = async () => {
    setLoading(true);
    try {
      const [groupRes, messagesRes] = await Promise.all([
        axios.get(`/api/travel-buddy/groups/${groupId}`),
        axios.get(`/api/travel-buddy/groups/${groupId}/messages`)
      ]);

      setGroup(groupRes.data.data.group);
      setUserMembership(groupRes.data.data.userMembership);
      setMessages(messagesRes.data.data.messages);
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to load group details');
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message) => {
    setMessages(prev => [...prev, message]);
  };

  const handleTyping = ({ userId, userName }) => {
    setTypingUsers(prev => new Set(prev).add(userName));
  };

  const handleStopTyping = ({ userId }) => {
    setTypingUsers(prev => {
      const newSet = new Set(prev);
      newSet.delete(userId);
      return newSet;
    });
  };

  const handleMemberJoined = ({ member }) => {
    setGroup(prev => ({
      ...prev,
      members: [...prev.members, member]
    }));
    toast.success(`${member.user.name} joined the group`);
  };

  const handleMemberLeft = ({ userId }) => {
    setGroup(prev => ({
      ...prev,
      members: prev.members.filter(m => m.userId !== userId)
    }));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await axios.post(`/api/travel-buddy/groups/${groupId}/messages`, {
        content: newMessage
      });
      setNewMessage('');
      
      // Stop typing indicator
      if (socket) {
        socket.emit('group:stop-typing', { groupId, userId: user.id });
      }
    } catch (error) {
      console.error('Send message error:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleTypingStart = () => {
    if (socket) {
      socket.emit('group:typing', {
        groupId,
        userId: user.id,
        userName: user.name
      });
    }
  };

  const handleTypingStop = () => {
    if (socket) {
      socket.emit('group:stop-typing', { groupId, userId: user.id });
    }
  };

  const handleApproveMember = async (memberId) => {
    try {
      await axios.put(`/api/travel-buddy/groups/${groupId}/members/${memberId}/approve`);
      toast.success('Member approved');
      fetchGroupDetails();
    } catch (error) {
      console.error('Approve error:', error);
      toast.error('Failed to approve member');
    }
  };

  const handleRejectMember = async (memberId) => {
    try {
      await axios.put(`/api/travel-buddy/groups/${groupId}/members/${memberId}/reject`);
      toast.success('Member rejected');
      fetchGroupDetails();
    } catch (error) {
      console.error('Reject error:', error);
      toast.error('Failed to reject member');
    }
  };

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group?')) return;

    try {
      await axios.post(`/api/travel-buddy/groups/${groupId}/leave`);
      toast.success('Left group successfully');
      navigate('/travel-buddy');
    } catch (error) {
      console.error('Leave error:', error);
      toast.error('Failed to leave group');
    }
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

  if (!group) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Group not found</h2>
            <button
              onClick={() => navigate('/travel-buddy')}
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-xl font-semibold"
            >
              Back to Groups
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  const isAdmin = userMembership?.role === 'ADMIN';
  const isMember = userMembership?.status === 'APPROVED';
  const isPending = userMembership?.status === 'PENDING';

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Back Button */}
          <button
            onClick={() => navigate('/travel-buddy')}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Groups
          </button>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left Column - Group Info */}
            <div className="lg:col-span-1 space-y-6">
              {/* Group Header */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <h1 className="text-2xl font-bold text-gray-900">{group.title}</h1>
                  {isAdmin && (
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  )}
                </div>

                <p className="text-gray-600 mb-6">{group.description}</p>

                {/* Quick Info */}
                <div className="space-y-3">
                  <div className="flex items-center text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-orange-600" />
                    <span className="font-semibold">{group.destination}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="w-4 h-4 mr-2 text-blue-600" />
                    <span>
                      {new Date(group.startDate).toLocaleDateString()} - {new Date(group.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <DollarSign className="w-4 h-4 mr-2 text-green-600" />
                    <span>{group.budgetRange}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Users className="w-4 h-4 mr-2 text-purple-600" />
                    <span>
                      {group.members.filter(m => m.status === 'APPROVED').length}/{group.maxMembers} Members
                    </span>
                  </div>
                </div>

                {/* Interests */}
                {group.interests?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Interests</p>
                    <div className="flex flex-wrap gap-2">
                      {group.interests.map((interest, idx) => (
                        <span key={idx} className="bg-orange-50 text-orange-600 text-xs px-2 py-1 rounded-full">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-6 space-y-3">
                  {!userMembership && (
                    <button
                      onClick={() => handleJoinGroup(groupId)}
                      className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center"
                    >
                      <UserPlus className="w-5 h-5 mr-2" />
                      Join Group
                    </button>
                  )}
                  {isPending && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
                      <Clock className="w-5 h-5 text-yellow-600 mx-auto mb-1" />
                      <p className="text-sm text-yellow-700 font-semibold">Pending Approval</p>
                    </div>
                  )}
                  {isMember && !isAdmin && (
                    <button
                      onClick={handleLeaveGroup}
                      className="w-full bg-red-100 hover:bg-red-200 text-red-600 py-3 rounded-lg font-semibold flex items-center justify-center"
                    >
                      <UserMinus className="w-5 h-5 mr-2" />
                      Leave Group
                    </button>
                  )}
                </div>
              </div>

              {/* Members List */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Members ({group.members.filter(m => m.status === 'APPROVED').length})
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {group.members
                    .filter(m => m.status === 'APPROVED')
                    .map(member => (
                      <div key={member.id} className="flex items-center space-x-3">
                        {member.user.profileImage ? (
                          <img
                            src={member.user.profileImage}
                            alt={member.user.name}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold">
                            {member.user.name.charAt(0)}
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{member.user.name}</p>
                          {member.role === 'ADMIN' && (
                            <p className="text-xs text-orange-600">Admin</p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>

                {/* Pending Members (Admin Only) */}
                {isAdmin && group.members.filter(m => m.status === 'PENDING').length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-bold text-gray-700 mb-3">
                      Pending Approval ({group.members.filter(m => m.status === 'PENDING').length})
                    </h4>
                    <div className="space-y-3">
                      {group.members
                        .filter(m => m.status === 'PENDING')
                        .map(member => (
                          <div key={member.id} className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              {member.user.profileImage ? (
                                <img
                                  src={member.user.profileImage}
                                  alt={member.user.name}
                                  className="w-8 h-8 rounded-full"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-white text-sm font-bold">
                                  {member.user.name.charAt(0)}
                                </div>
                              )}
                              <p className="text-sm font-semibold text-gray-900">{member.user.name}</p>
                            </div>
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleApproveMember(member.id)}
                                className="text-green-600 hover:text-green-700"
                              >
                                <CheckCircle className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleRejectMember(member.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Chat */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-lg h-[calc(100vh-200px)] flex flex-col">
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <MessageCircle className="w-5 h-5 text-orange-600" />
                    <h3 className="font-bold text-gray-900">Group Chat</h3>
                  </div>
                  <span className="text-sm text-gray-500">
                    {group.members.filter(m => m.status === 'APPROVED').length} members
                  </span>
                </div>

                {/* Messages */}
                {isMember ? (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {messages.map((msg, idx) => {
                        const isOwn = msg.senderId === user.id;
                        return (
                          <div key={idx} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
                              {!isOwn && (
                                <p className="text-xs text-gray-500 mb-1 ml-2">
                                  {msg.sender?.name || 'Unknown User'}
                                </p>
                              )}
                              <div
                                className={`rounded-2xl px-4 py-2 ${
                                  isOwn
                                    ? 'bg-orange-600 text-white'
                                    : 'bg-gray-100 text-gray-900'
                                }`}
                              >
                                <p className="text-sm">{msg.content}</p>
                                <p className={`text-xs mt-1 ${isOwn ? 'text-orange-100' : 'text-gray-500'}`}>
                                  {new Date(msg.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Typing Indicator */}
                    {typingUsers.size > 0 && (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
                      </div>
                    )}

                    {/* Message Input */}
                    <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
                      <div className="flex space-x-3">
                        <input
                          type="text"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onFocus={handleTypingStart}
                          onBlur={handleTypingStop}
                          placeholder="Type a message..."
                          className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                        <button
                          type="submit"
                          disabled={!newMessage.trim() || sending}
                          className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 text-white p-3 rounded-full transition-colors"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center p-8 text-center">
                    <div>
                      <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Join to Chat</h3>
                      <p className="text-gray-600 mb-6">
                        You must be a member to participate in the group chat
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default TripGroupDetail;