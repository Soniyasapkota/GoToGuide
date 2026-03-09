// frontend/src/components/social/MessagesPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ArrowLeft, Send, Search, MessageCircle, Loader, ChevronRight } from 'lucide-react';
import { getConversations, getDirectMessages, sendDirectMessage } from '../../config/socialApi'; // FIXED
import { getMyTripGroups } from '../../config/tripApi'; // FIXED
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const Avatar = ({ user, size = 'md' }) => {
  const sizes = { sm: 'w-8 h-8 text-sm', md: 'w-10 h-10 text-base', lg: 'w-12 h-12 text-lg' };
  if (user?.profileImage) return <img src={user.profileImage} alt={user.name} className={`${sizes[size]} rounded-full object-cover flex-shrink-0`} />;
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {user?.name?.charAt(0)?.toUpperCase()}
    </div>
  );
};

const MessagesPage = () => {
  const { userId: paramUserId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchInbox();
    if (paramUserId) openDirectChat(paramUserId);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (msg) => {
      setMessages(prev => [...prev, msg]);
    };
    socket.on('message:new', handleNew);
    socket.on('group:message:new', handleNew);
    return () => { socket.off('message:new', handleNew); socket.off('group:message:new', handleNew); };
  }, [socket, activeChat]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const fetchInbox = async () => {
    setLoading(true);
    try {
      const [dmRes, grpRes] = await Promise.all([getConversations(), getMyTripGroups()]);
      setConversations(dmRes.data.data.conversations || []);
      setGroups(grpRes.data.data.groups || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const openDirectChat = async (userId) => {
    const u = conversations.find(c => c.user.id === userId)?.user || { id: userId, name: 'User' };
    setActiveChat({ type: 'dm', id: userId, user: u });
    try {
      const res = await getDirectMessages(userId);
      setMessages(res.data.data.messages);
    } catch { toast.error('Failed to load messages'); }
  };

  const openGroupChat = async (group) => {
    setActiveChat({ type: 'group', id: group.id, group });
    navigate(`/trips/groups/${group.id}`); // FIXED route
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeChat) return;
    setSending(true);
    const content = newMsg.trim();
    setNewMsg('');
    try {
      if (activeChat.type === 'dm') {
        const res = await sendDirectMessage(activeChat.id, content);
        setMessages(prev => [...prev, res.data.data.message]);
      }
    } catch { toast.error('Failed to send'); }
    finally { setSending(false); }
  };

  const filteredConversations = conversations.filter(c => c.user.name.toLowerCase().includes(search.toLowerCase()));
  const filteredGroups = groups.filter(g => g.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto h-[calc(100vh-64px)] flex bg-white shadow-sm rounded-none lg:rounded-2xl overflow-hidden mt-0 lg:mt-6">
          
          {/* Sidebar */}
          <div className={`w-full lg:w-80 flex-shrink-0 border-r border-gray-100 flex flex-col ${activeChat ? 'hidden lg:flex' : 'flex'}`}>
            {/* Header */}
            <div className="px-5 pt-5 pb-3 border-b border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Messages</h2>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
                  className="w-full bg-gray-100 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-400" />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center py-10"><Loader className="w-6 h-6 animate-spin text-gray-400" /></div>
              ) : (
                <>
                  {/* DMs */}
                  {filteredConversations.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide px-5 py-3">Direct Messages</p>
                      {filteredConversations.map(c => (
                        <button key={c.user.id} onClick={() => openDirectChat(c.user.id)}
                          className={`w-full flex items-center space-x-3 px-5 py-3.5 hover:bg-gray-50 transition-colors ${activeChat?.id === c.user.id ? 'bg-orange-50' : ''}`}>
                          <div className="relative">
                            <Avatar user={c.user} />
                            {c.unreadCount > 0 && (
                              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                                {c.unreadCount > 9 ? '9+' : c.unreadCount}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <p className={`text-sm ${c.unreadCount > 0 ? 'font-bold text-gray-900' : 'font-medium text-gray-800'} truncate`}>{c.user.name}</p>
                            <p className="text-xs text-gray-500 truncate">{c.lastMessage?.content}</p>
                          </div>
                          <span className="text-xs text-gray-400 flex-shrink-0">{c.lastMessage && new Date(c.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Groups */}
                  {filteredGroups.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide px-5 py-3">Group Chats</p>
                      {filteredGroups.map(g => (
                        <button key={g.id} onClick={() => openGroupChat(g)}
                          className="w-full flex items-center space-x-3 px-5 py-3.5 hover:bg-gray-50 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white font-bold flex-shrink-0 text-base">
                            {g.name.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-medium text-gray-800 truncate">{g.name}</p>
                            <p className="text-xs text-gray-500 truncate">{g.destination}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredConversations.length === 0 && filteredGroups.length === 0 && (
                    <div className="text-center py-12 px-6">
                      <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-gray-600 mb-1">No conversations yet</p>
                      <p className="text-xs text-gray-400">Find travelers and start chatting</p>
                      <button onClick={() => navigate('/social')} className="mt-4 text-sm text-orange-600 font-medium hover:text-orange-700">
                        Explore Social →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Chat Pane */}
          {activeChat ? (
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              <div className="px-5 py-4 border-b border-gray-100 flex items-center space-x-3 bg-white">
                <button className="lg:hidden p-1.5 hover:bg-gray-100 rounded-full" onClick={() => setActiveChat(null)}>
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <Avatar user={activeChat.user} />
                <div className="flex-1">
                  <p className="font-bold text-gray-900 text-sm">{activeChat.user?.name}</p>
                  <p className="text-xs text-gray-500">{activeChat.type === 'dm' ? 'Direct message' : activeChat.group?.destination}</p>
                </div>
                {activeChat.type === 'dm' && (
                  <button onClick={() => navigate(`/social/profile/${activeChat.id}`)} className="text-xs text-orange-600 font-medium hover:text-orange-700">Profile</button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50">
                {messages.length === 0 && (
                  <div className="text-center py-12">
                    <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    <p className="text-sm text-gray-500">Start the conversation!</p>
                  </div>
                )}
                {messages.map((msg, i) => {
                  const isOwn = msg.senderId === user?.id;
                  return (
                    <div key={i} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} items-end space-x-2`}>
                      {!isOwn && <Avatar user={msg.sender || activeChat.user} size="sm" />}
                      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
                        <div className={`rounded-2xl px-4 py-2.5 ${isOwn ? 'bg-orange-600 text-white rounded-br-md' : 'bg-white text-gray-900 shadow-sm rounded-bl-md'}`}>
                          <p className="text-sm leading-relaxed">{msg.content}</p>
                        </div>
                        <p className={`text-xs mt-1 ${isOwn ? 'text-right text-gray-400' : 'text-gray-400'}`}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={handleSend} className="px-5 py-4 border-t border-gray-100 bg-white">
                <div className="flex items-center space-x-3">
                  <input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Type a message..."
                    className="flex-1 bg-gray-100 rounded-full px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-orange-400" />
                  <button type="submit" disabled={!newMsg.trim() || sending}
                    className="w-10 h-10 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-200 text-white rounded-full flex items-center justify-center transition-colors">
                    {sending ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="hidden lg:flex flex-1 items-center justify-center bg-gray-50">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <p className="text-lg font-bold text-gray-600 mb-1">Your Messages</p>
                <p className="text-sm text-gray-400">Select a conversation to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MessagesPage;