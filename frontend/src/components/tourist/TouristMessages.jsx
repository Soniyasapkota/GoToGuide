import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Search, MapPin } from 'lucide-react';
import Layout from '../layout/Layout';
import axios from '../../config/axiosConfig';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function TouristMessages() {
  const navigate        = useNavigate();
  const { user }        = useAuth();
  const [convs, setConvs]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery]     = useState('');

  useEffect(() => { fetchConvs(); }, []);

  const fetchConvs = async () => {
    try {
      const r    = await axios.get('/api/messages/conversations');
      const data = r.data.data.conversations;
      setConvs(data.map(c => ({
        id:          c.partner.id,
        partner:     c.partner,
        lastMessage: {
          content:   c.lastMessage.content,
          createdAt: c.lastMessage.createdAt,
          isOwn:     c.lastMessage.senderId === user?.id,
        },
        unread: c.unreadCount,
      })));
    } catch { toast.error('Failed to load conversations'); }
    finally    { setLoading(false); }
  };

  const fmtTime = (iso) => {
    const d    = new Date(iso);
    const now  = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60)          return 'now';
    if (diff < 3600)        return `${Math.floor(diff / 60)}m`;
    if (diff < 86400)       return `${Math.floor(diff / 3600)}h`;
    if (diff < 604800)      return `${Math.floor(diff / 86400)}d`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const preview = (text) => {
    try {
      const p = JSON.parse(text);
      if (p.type === 'location') return '📍 Location shared';
    } catch {}
    return text;
  };

  const filtered = convs.filter(c =>
    c.partner.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <Layout>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />

      <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        <div className="max-w-2xl mx-auto px-4 py-8">

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
            <p className="text-gray-500 text-sm mt-1">Your conversations with guides</p>
          </div>

          {/* Search */}
          <div className="relative mb-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search conversations…"
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 transition-all shadow-sm"
            />
          </div>

          {/* List */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gray-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-100 rounded w-1/3" />
                      <div className="h-3 bg-gray-100 rounded w-2/3" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
              <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
                {query
                  ? <Search className="w-7 h-7 text-orange-400" />
                  : <MessageCircle className="w-7 h-7 text-orange-400" />
                }
              </div>
              <p className="text-gray-700 font-semibold">
                {query ? 'No matches found' : 'No conversations yet'}
              </p>
              <p className="text-gray-400 text-sm mt-2">
                {query ? 'Try a different name' : 'Browse tours and message a guide to get started'}
              </p>
              {!query && (
                <button onClick={() => navigate('/tours')}
                  className="mt-5 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm shadow-orange-200 active:scale-95">
                  Browse Tours
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(c => (
                <button key={c.id} onClick={() => navigate(`/messages/${c.id}`)}
                  className="w-full bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-orange-100 transition-all text-left p-4 group active:scale-[0.99]">
                  <div className="flex items-center gap-4">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                        {c.partner.profileImage
                          ? <img src={c.partner.profileImage} alt="" className="w-full h-full object-cover" />
                          : c.partner.name.charAt(0).toUpperCase()
                        }
                      </div>
                      {c.unread > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1.5 border-2 border-white shadow-sm">
                          {c.unread > 9 ? '9+' : c.unread}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-1">
                        <p className={`font-semibold truncate ${c.unread > 0 ? 'text-gray-900' : 'text-gray-800'}`}>
                          {c.partner.name}
                        </p>
                        <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                          {fmtTime(c.lastMessage.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 capitalize mb-1">{c.partner.role?.toLowerCase()}</p>
                      <p className={`text-sm truncate ${c.unread > 0 ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                        {c.lastMessage.isOwn && <span className="text-gray-400 font-normal">You: </span>}
                        {preview(c.lastMessage.content)}
                      </p>
                    </div>

                    {/* Chevron */}
                    <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-gray-300">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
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
}