import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Send, ArrowLeft, MessageCircle, Loader, Radio, MapPin,
  X, Maximize2, Minimize2, WifiOff, CheckCheck, Clock,
  Navigation, Globe
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

// ── Leaflet icon fix ──────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const makeDotIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="
    width:16px;height:16px;border-radius:50%;
    background:${color};border:3px solid #fff;
    box-shadow:0 2px 8px ${color}88;
  "></div>`,
  iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -10],
});
const myDot      = makeDotIcon('#f97316');
const partnerDot = makeDotIcon('#3b82f6');

function MapController({ myLoc, partnerLoc, fullscreen }) {
  const map = useMap();
  useEffect(() => {
    if (myLoc && partnerLoc) {
      map.fitBounds([[myLoc.lat, myLoc.lng], [partnerLoc.lat, partnerLoc.lng]], { padding: [60, 60] });
    } else if (myLoc)      { map.setView([myLoc.lat, myLoc.lng], 15); }
    else if (partnerLoc)   { map.setView([partnerLoc.lat, partnerLoc.lng], 15); }
  }, [myLoc?.lat, myLoc?.lng, partnerLoc?.lat, partnerLoc?.lng]);
  useEffect(() => { setTimeout(() => map.invalidateSize(), 350); }, [fullscreen]);
  return null;
}

const GEO_OPTS = { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 };

function calcDistance(a, b) {
  if (!a || !b) return null;
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  const d = R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return d < 1000 ? `${Math.round(d)} m away` : `${(d / 1000).toFixed(2)} km away`;
}

// ═══════════════════════════════════════════════════════════════════
export default function RealTimeMessagesPage() {
  const { userId }        = useParams();
  const { user }          = useAuth();
  const navigate          = useNavigate();
  const routerLoc         = useLocation();
  const bottomRef         = useRef(null);
  const typingTimer       = useRef(null);
  const trackingInterval  = useRef(null);

  const {
    isConnected, newMessage, setNewMessage, typingUser, liveLocation,
    sendMessage: socketSend, startTyping, stopTyping,
    shareLocation: socketShare, startLiveTracking,
    updateLiveLocation, stopLiveTracking,
  } = useSocket();

  const [messages, setMessages]     = useState([]);
  const [draft, setDraft]           = useState('');
  const [partner, setPartner]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [sending, setSending]       = useState(false);
  const [hasAccess, setHasAccess]   = useState(false);
  const [reqStatus, setReqStatus]   = useState(null);

  // Map state
  const [showMap, setShowMap]             = useState(false);
  const [fullscreen, setFullscreen]       = useState(false);
  const [myLoc, setMyLoc]                 = useState(null);
  const [partnerLoc, setPartnerLoc]       = useState(null);
  const [myTrail, setMyTrail]             = useState([]);
  const [partnerTrail, setPartnerTrail]   = useState([]);
  const [isTracking, setIsTracking]       = useState(false);

  // ── Init ─────────────────────────────────────────────────────────
  useEffect(() => {
    checkAccess();
    loadConversation();
    return () => {
      if (trackingInterval.current) clearInterval(trackingInterval.current);
    };
  }, [userId]);

  useEffect(() => {
    if (newMessage && newMessage.receiverId === user.id) {
      setMessages(p => [...p, newMessage]);
      setNewMessage(null);
    }
  }, [newMessage]);

  useEffect(() => {
    if (liveLocation && liveLocation.userId !== user.id) {
      const pt = { lat: liveLocation.lat, lng: liveLocation.lng };
      setPartnerLoc(pt);
      setPartnerTrail(p => [...p, [pt.lat, pt.lng]]);
      if (!showMap) setShowMap(true);
    }
  }, [liveLocation]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // ── API ───────────────────────────────────────────────────────────
  const checkAccess = async () => {
    try {
      const r = await axios.get(`/api/messages/check-access/${userId}`);
      setHasAccess(r.data.data.hasAccess);
      setReqStatus(r.data.data.requestStatus);
    } catch {}
  };

  const loadConversation = async () => {
    try {
      const r  = await axios.get(`/api/messages/conversation/${userId}`);
      const ms = r.data.data.messages || [];
      setMessages(ms);
      if (ms.length > 0) {
        setPartner(ms[0].sender.id === user.id ? ms[0].receiver : ms[0].sender);
      } else {
        setPartner({ name: routerLoc.state?.guideName || 'User', id: userId });
      }
      await axios.put(`/api/messages/read/${userId}`);
    } catch { toast.error('Failed to load messages'); }
    finally  { setLoading(false); }
  };

  // ── Messaging ─────────────────────────────────────────────────────
  const sendMsg = async (e) => {
    e?.preventDefault();
    if (!draft.trim() || !hasAccess) return;
    setSending(true);
    try {
      const r   = await axios.post('/api/messages', { receiverId: userId, content: draft });
      const msg = r.data.data.message;
      socketSend(userId, msg);
      setMessages(p => [...p, msg]);
      setDraft('');
      stopTyping(userId);
    } catch { toast.error('Failed to send'); }
    finally  { setSending(false); }
  };

  const handleDraftChange = (e) => {
    setDraft(e.target.value);
    clearTimeout(typingTimer.current);
    if (isConnected) startTyping(userId, user.name);
    typingTimer.current = setTimeout(() => stopTyping(userId), 2000);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  };

  // ── Location ──────────────────────────────────────────────────────
  const shareOnce = () => {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, timestamp: new Date().toISOString() };
      await axios.post('/api/messages/share-location', { recipientId: userId, location: loc });
      socketShare(userId, { ...loc, userId: user.id, userName: user.name });
      const pt = { lat: loc.lat, lng: loc.lng };
      setMyLoc(pt);
      setMyTrail(p => [...p, [pt.lat, pt.lng]]);
      setShowMap(true);
      toast.success('Location shared');
    }, (err) => {
      toast.error(err.code === 1 ? 'Location permission denied' : 'Could not get location');
    }, GEO_OPTS);
  };

  const beginTracking = () => {
    if (!navigator.geolocation) return toast.error('Geolocation not supported');
    setIsTracking(true);
    startLiveTracking(userId, user.id);
    setShowMap(true);
    toast.success('Live tracking started');

    const push = () => {
      navigator.geolocation.getCurrentPosition((pos) => {
        const payload = {
          userId: user.id, userName: user.name,
          lat: pos.coords.latitude, lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy, timestamp: new Date().toISOString(),
        };
        const pt = { lat: payload.lat, lng: payload.lng };
        setMyLoc(pt);
        setMyTrail(p => [...p, [pt.lat, pt.lng]]);
        updateLiveLocation(userId, payload);
      }, (err) => {
        if (err.code === 1) { toast.error('Permission denied'); haltTracking(); }
      }, GEO_OPTS);
    };

    push();
    trackingInterval.current = setInterval(push, 5000);
  };

  const haltTracking = useCallback(() => {
    clearInterval(trackingInterval.current);
    trackingInterval.current = null;
    setIsTracking(false);
    stopLiveTracking(userId, user.id);
    toast.success('Tracking stopped');
  }, [userId]);

  // ── Request ───────────────────────────────────────────────────────
  const sendRequest = async () => {
    try {
      await axios.post('/api/messages/request', {
        guideId: userId,
        message: 'Hello! I would like to chat with you about your tours.',
      });
      toast.success('Request sent!');
      setReqStatus('PENDING');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  // ── Message renderer ──────────────────────────────────────────────
  const renderMsg = (msg) => {
    const own = msg.senderId === user.id;
    let isLoc = false, locData = null;
    try { const p = JSON.parse(msg.content); if (p.type === 'location') { isLoc = true; locData = p; } } catch {}

    if (isLoc) return (
      <div key={msg.id} className={`flex ${own ? 'justify-end' : 'justify-start'} mb-3`}>
        <div className={`rounded-2xl overflow-hidden max-w-[200px] ${own ? 'bg-orange-500' : 'bg-white border border-gray-100 shadow-sm'}`}>
          <div className="p-3.5">
            <div className={`flex items-center gap-2 mb-2 ${own ? 'text-white' : 'text-gray-800'}`}>
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="text-xs font-semibold">Location</span>
            </div>
            <p className={`text-[10px] mb-2.5 ${own ? 'text-orange-200' : 'text-gray-400'}`}>
              {new Date(locData.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
            <a href={`https://www.google.com/maps?q=${locData.latitude},${locData.longitude}`}
              target="_blank" rel="noopener noreferrer"
              className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl transition-colors ${
                own ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-blue-50 hover:bg-blue-100 text-blue-600'
              }`}>
              <Globe className="w-3 h-3" /> Open in Maps
            </a>
          </div>
        </div>
      </div>
    );

    return (
      <div key={msg.id} className={`flex ${own ? 'justify-end' : 'justify-start'} mb-2`}>
        {!own && (
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-xs font-bold flex items-center justify-center mr-2 flex-shrink-0 self-end mb-1">
            {partner?.name?.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex flex-col">
          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed max-w-xs lg:max-w-sm ${
            own
              ? 'bg-orange-500 text-white rounded-br-sm'
              : 'bg-white text-gray-800 border border-gray-100 shadow-sm rounded-bl-sm'
          }`}>
            {msg.content}
          </div>
          <span className={`text-[10px] mt-1 px-1 text-gray-400 ${own ? 'text-right' : 'text-left'}`}>
            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {own && <CheckCheck className="w-3 h-3 inline ml-1 text-orange-400" />}
          </span>
        </div>
      </div>
    );
  };

  // ── No-access gate ────────────────────────────────────────────────
  if (!loading && !hasAccess) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm w-full text-center">
        <div className="w-18 h-18 w-[72px] h-[72px] bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-5">
          <MessageCircle className="w-9 h-9 text-orange-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Start a conversation</h2>
        <p className="text-gray-500 text-sm mb-7 leading-relaxed">
          Send a request to {partner?.name || 'this guide'} to begin chatting.
        </p>
        {reqStatus === 'PENDING' ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <Clock className="w-7 h-7 text-amber-500 mx-auto mb-2" />
            <p className="text-amber-800 font-semibold text-sm">Request pending</p>
            <p className="text-amber-600 text-xs mt-1">Waiting for the guide to accept</p>
          </div>
        ) : (
          <button onClick={sendRequest}
            className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3.5 rounded-2xl font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-orange-100 active:scale-95">
            Send Message Request
          </button>
        )}
        <button onClick={() => navigate(-1)} className="mt-5 text-sm text-gray-400 hover:text-gray-600">← Go back</button>
      </div>
    </div>
  );

  const distance = calcDistance(myLoc, partnerLoc);

  // ── Main layout ───────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-gray-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />
      <style>{`
        .msg-scroll::-webkit-scrollbar{width:4px}
        .msg-scroll::-webkit-scrollbar-track{background:transparent}
        .msg-scroll::-webkit-scrollbar-thumb{background:#e5e7eb;border-radius:4px}
        .leaflet-container{font-family:'DM Sans',sans-serif}
      `}</style>

      {/* HEADER */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 z-10 flex-shrink-0 shadow-sm">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors -ml-1">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden shadow-sm">
          {partner?.profileImage
            ? <img src={partner.profileImage} alt="" className="w-full h-full object-cover" />
            : partner?.name?.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">{loading ? '...' : (partner?.name || 'User')}</p>
          <p className="text-xs text-gray-400 capitalize">{partner?.role?.toLowerCase()}</p>
        </div>
        {isConnected
          ? <span className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full font-medium">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />Live
            </span>
          : <span className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-50 px-2.5 py-1 rounded-full">
              <WifiOff className="w-3 h-3" />Offline
            </span>
        }
      </div>

      {/* MAP PANEL */}
      {showMap && (
        <div className={`relative bg-gray-200 flex-shrink-0 transition-all duration-300 ${
          fullscreen ? 'fixed inset-0 z-50' : 'h-60 md:h-72'
        }`}>
          <MapContainer
            center={myLoc ? [myLoc.lat, myLoc.lng] : partnerLoc ? [partnerLoc.lat, partnerLoc.lng] : [27.7172, 85.3240]}
            zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
            />

            {/* Orange trail = my path */}
            {myTrail.length > 1 && (
              <Polyline positions={myTrail}
                pathOptions={{ color: '#f97316', weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }} />
            )}
            {/* Blue trail = partner's path */}
            {partnerTrail.length > 1 && (
              <Polyline positions={partnerTrail}
                pathOptions={{ color: '#3b82f6', weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }} />
            )}
            {/* Dashed connector between current positions */}
            {myLoc && partnerLoc && (
              <Polyline positions={[[myLoc.lat, myLoc.lng], [partnerLoc.lat, partnerLoc.lng]]}
                pathOptions={{ color: '#9ca3af', weight: 2, opacity: 0.6, dashArray: '6 8' }} />
            )}

            {myLoc && (
              <Marker position={[myLoc.lat, myLoc.lng]} icon={myDot}>
                <Popup><b className="text-xs">You</b></Popup>
              </Marker>
            )}
            {partnerLoc && (
              <Marker position={[partnerLoc.lat, partnerLoc.lng]} icon={partnerDot}>
                <Popup><b className="text-xs">{partner?.name}</b></Popup>
              </Marker>
            )}
            <MapController myLoc={myLoc} partnerLoc={partnerLoc} fullscreen={fullscreen} />
          </MapContainer>

          {/* Map controls (top-right) */}
          <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-2">
            <button onClick={() => setFullscreen(f => !f)}
              className="w-9 h-9 bg-white rounded-xl shadow-md flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors">
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button onClick={() => { setShowMap(false); setFullscreen(false); }}
              className="w-9 h-9 bg-white rounded-xl shadow-md flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Legend chip (bottom-left) */}
          <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-sm rounded-2xl shadow-md px-3 py-2 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span className="text-xs font-medium text-gray-700">You</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span className="text-xs font-medium text-gray-700">{partner?.name?.split(' ')[0] || 'Partner'}</span>
            </div>
            {distance && (
              <><div className="w-px h-3.5 bg-gray-200" />
              <span className="text-xs font-semibold text-gray-500">{distance}</span></>
            )}
          </div>

          {/* Live tracking badge (top-left) */}
          {isTracking && (
            <div className="absolute top-3 left-3 z-[1000] bg-orange-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />Broadcasting
            </div>
          )}
        </div>
      )}

      {/* MESSAGES AREA */}
      <div className="flex-1 overflow-y-auto msg-scroll px-4 py-4 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader className="w-5 h-5 text-orange-400 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-14 h-14 bg-orange-50 rounded-full flex items-center justify-center mb-3">
              <MessageCircle className="w-7 h-7 text-orange-400" />
            </div>
            <p className="text-gray-500 text-sm font-medium">No messages yet</p>
            <p className="text-gray-400 text-xs mt-1">Say hello to get started!</p>
          </div>
        ) : (
          <>
            {messages.map(renderMsg)}
            {typingUser && (
              <div className="flex items-end gap-2 mb-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {partner?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-sm px-4 py-3">
                  <div className="flex gap-1">
                    {[0, 150, 300].map(d => (
                      <span key={d} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* LOCATION ACTION BAR */}
      <div className="bg-white border-t border-gray-100 px-4 py-2 flex items-center gap-1 flex-shrink-0">
        <button onClick={shareOnce}
          className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-orange-600 hover:bg-orange-50 px-3 py-2 rounded-xl transition-all">
          <Navigation className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share location</span>
          <span className="sm:hidden">Share</span>
        </button>

        <span className="w-px h-4 bg-gray-200 mx-1" />

        {isTracking ? (
          <button onClick={haltTracking}
            className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-xl transition-all">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="hidden sm:inline">Stop tracking</span>
            <span className="sm:hidden">Stop</span>
          </button>
        ) : (
          <button onClick={beginTracking}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-orange-600 hover:bg-orange-50 px-3 py-2 rounded-xl transition-all">
            <Radio className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live track</span>
            <span className="sm:hidden">Track</span>
          </button>
        )}

        {(myLoc || partnerLoc) && !showMap && (
          <>
            <span className="w-px h-4 bg-gray-200 mx-1" />
            <button onClick={() => setShowMap(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-orange-600 hover:bg-orange-50 px-3 py-2 rounded-xl transition-all">
              <MapPin className="w-3.5 h-3.5" />
              Map
            </button>
          </>
        )}
      </div>

      {/* INPUT BAR */}
      <div className="bg-white border-t border-gray-100 px-4 pb-5 pt-3 flex-shrink-0">
        {!isConnected && (
          <p className="text-center text-xs text-amber-600 mb-2">Reconnecting… messages still send normally.</p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={draft} onChange={handleDraftChange} onKeyDown={onKeyDown}
            placeholder="Type a message…" rows={1}
            disabled={!hasAccess}
            className="flex-1 resize-none bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-100 transition-all disabled:opacity-50"
            style={{ maxHeight: '120px', overflowY: 'auto' }}
          />
          <button onClick={sendMsg} disabled={sending || !draft.trim() || !hasAccess}
            className="w-11 h-11 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-2xl flex items-center justify-center shadow-md shadow-orange-200 hover:opacity-90 transition-all active:scale-95 disabled:opacity-40 disabled:shadow-none flex-shrink-0">
            {sending ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}