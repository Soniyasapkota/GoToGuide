import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  MessageCircle, CheckCircle, XCircle, Clock, User, Mail,
  Phone, Send, Inbox, MapPin, X, Maximize2, Minimize2,
  Radio, Navigation, Navigation2, Globe, ChevronRight
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Layout from '../components/layout/Layout';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';

// ── Leaflet setup ─────────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});
const makeDot = (color) => L.divIcon({
  className: '',
  html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px ${color}88"></div>`,
  iconSize: [14, 14], iconAnchor: [7, 7], popupAnchor: [0, -8],
});
const myDot      = makeDot('#f97316');
const partnerDot = makeDot('#3b82f6');

function MapController({ myLoc, partnerLoc, fs }) {
  const map = useMap();
  useEffect(() => {
    if (myLoc && partnerLoc) {
      map.fitBounds([[myLoc.lat, myLoc.lng], [partnerLoc.lat, partnerLoc.lng]], { padding: [55, 55] });
    } else if (myLoc)     { map.setView([myLoc.lat, myLoc.lng], 15); }
    else if (partnerLoc)  { map.setView([partnerLoc.lat, partnerLoc.lng], 15); }
  }, [myLoc?.lat, myLoc?.lng, partnerLoc?.lat, partnerLoc?.lng]);
  useEffect(() => { setTimeout(() => map.invalidateSize(), 350); }, [fs]);
  return null;
}

const GEO = { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 };

function calcDist(a, b) {
  if (!a || !b) return null;
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  const d = R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(2)} km`;
}

// ═══════════════════════════════════════════════════════════════════
export default function GuideMessageRequests() {
  const { user }    = useAuth();
  const navigate    = useNavigate();
  const { newMessageRequest, setNewMessageRequest, liveLocation,
          startLiveTracking, updateLiveLocation, stopLiveTracking,
          shareLocation: socketShare } = useSocket();

  const trackRef = useRef(null);

  const [pending,  setPending]  = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState('pending');

  // Active chat / location state
  const [activeChat, setActiveChat]       = useState(null); // tourist id for location sharing
  const [activeName, setActiveName]       = useState('');
  const [showMap,    setShowMap]          = useState(false);
  const [fullscreen, setFullscreen]       = useState(false);
  const [myLoc,      setMyLoc]            = useState(null);
  const [partnerLoc, setPartnerLoc]       = useState(null);
  const [myTrail,    setMyTrail]          = useState([]);
  const [partnerTrail, setPartnerTrail]   = useState([]);
  const [isTracking,   setIsTracking]     = useState(false);

  // ── Init ─────────────────────────────────────────────────────────
  useEffect(() => { fetchRequests(); return () => clearInterval(trackRef.current); }, []);

  useEffect(() => {
    if (newMessageRequest) {
      toast.success('New message request!');
      setPending(p => [newMessageRequest.request, ...p]);
      setNewMessageRequest(null);
    }
  }, [newMessageRequest]);

  useEffect(() => {
    if (liveLocation && liveLocation.userId !== user?.id) {
      const pt = { lat: liveLocation.lat, lng: liveLocation.lng };
      setPartnerLoc(pt);
      setPartnerTrail(p => [...p, [pt.lat, pt.lng]]);
      if (!showMap) setShowMap(true);
    }
  }, [liveLocation]);

  // ── API ───────────────────────────────────────────────────────────
  const fetchRequests = async () => {
    try {
      const [pRes, aRes] = await Promise.all([
        axios.get('/api/messages/requests/pending'),
        axios.get('/api/messages/requests/accepted'),
      ]);
      setPending(pRes.data.data.requests || []);
      setAccepted(aRes.data.data.requests || []);
    } catch { toast.error('Failed to load requests'); }
    finally   { setLoading(false); }
  };

  const handleAccept = async (reqId, touristId, touristName) => {
    try {
      await axios.put(`/api/messages/request/${reqId}/accept`);
      toast.success('Request accepted!');
      const req = pending.find(r => r.id === reqId);
      if (req) {
        setPending(p => p.filter(r => r.id !== reqId));
        setAccepted(p => [{ ...req, status: 'ACCEPTED' }, ...p]);
      }
    } catch { toast.error('Failed to accept'); }
  };

  const handleReject = async (reqId) => {
    if (!confirm('Reject this request?')) return;
    try {
      await axios.put(`/api/messages/request/${reqId}/reject`);
      toast.success('Request rejected');
      setPending(p => p.filter(r => r.id !== reqId));
    } catch { toast.error('Failed to reject'); }
  };

  // ── Location ──────────────────────────────────────────────────────
  const openLocationFor = (touristId, touristName) => {
    setActiveChat(touristId);
    setActiveName(touristName);
    setShowMap(true);
    setMyTrail([]); setPartnerTrail([]);
    setMyLoc(null); setPartnerLoc(null);
  };

  const shareOnce = () => {
    if (!activeChat) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, timestamp: new Date().toISOString() };
      await axios.post('/api/messages/share-location', { recipientId: activeChat, location: loc });
      socketShare(activeChat, { ...loc, userId: user.id, userName: user.name });
      const pt = { lat: loc.lat, lng: loc.lng };
      setMyLoc(pt);
      setMyTrail(p => [...p, [pt.lat, pt.lng]]);
      toast.success('Location shared');
    }, (err) => toast.error(err.code === 1 ? 'Permission denied' : 'Could not get location'), GEO);
  };

  const beginTracking = () => {
    if (!activeChat || !navigator.geolocation) return;
    setIsTracking(true);
    startLiveTracking(activeChat, user.id);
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
        updateLiveLocation(activeChat, payload);
      }, (err) => {
        if (err.code === 1) { toast.error('Permission denied'); haltTracking(); }
      }, GEO);
    };

    push();
    trackRef.current = setInterval(push, 5000);
  };

  const haltTracking = useCallback(() => {
    clearInterval(trackRef.current); trackRef.current = null;
    setIsTracking(false);
    if (activeChat) stopLiveTracking(activeChat, user.id);
    toast.success('Tracking stopped');
  }, [activeChat]);

  // ── Renders ───────────────────────────────────────────────────────
  const RequestCard = ({ req, isPending }) => (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="p-5">
        {/* Tourist info */}
        <div className="flex items-start gap-4 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0 overflow-hidden">
            {req.tourist.profileImage
              ? <img src={req.tourist.profileImage} alt="" className="w-full h-full object-cover" />
              : req.tourist.name.charAt(0).toUpperCase()
            }
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-gray-900">{req.tourist.name}</p>
                <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${
                isPending ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {isPending ? 'Pending' : 'Active'}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 mt-2">
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Mail className="w-3 h-3" />{req.tourist.email}
              </span>
              {req.tourist.phone && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Phone className="w-3 h-3" />{req.tourist.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Message preview */}
        {req.message && (
          <div className="bg-gray-50 rounded-xl p-3 mb-4 border-l-3 border-l-2 border-orange-200">
            <p className="text-xs text-gray-600 italic leading-relaxed">"{req.message}"</p>
          </div>
        )}

        {/* Actions */}
        {isPending ? (
          <div className="flex gap-2">
            <button onClick={() => handleAccept(req.id, req.touristId, req.tourist.name)}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity active:scale-95 shadow-sm shadow-emerald-200">
              <CheckCircle className="w-4 h-4" /> Accept
            </button>
            <button onClick={() => handleReject(req.id)}
              className="flex-1 flex items-center justify-center gap-2 bg-gray-50 text-gray-600 hover:bg-red-50 hover:text-red-600 py-2.5 rounded-xl text-sm font-semibold transition-colors">
              <XCircle className="w-4 h-4" /> Decline
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => navigate(`/messages/${req.touristId}`)}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity active:scale-95 shadow-sm shadow-orange-200">
              <Send className="w-4 h-4" /> Open chat
            </button>
            <button
              onClick={() => openLocationFor(req.touristId, req.tourist.name)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeChat === req.touristId && showMap
                  ? 'bg-orange-100 text-orange-700'
                  : 'bg-gray-50 text-gray-600 hover:bg-orange-50 hover:text-orange-600'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span className="hidden sm:inline">Location</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const dist = calcDist(myLoc, partnerLoc);

  return (
    <Layout>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />
      <style>{`.leaflet-container{font-family:'DM Sans',sans-serif}`}</style>

      <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        <div className="max-w-3xl mx-auto px-4 py-8">

          {/* Page header */}
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
            <p className="text-gray-500 text-sm mt-1">Manage tourist requests and location sharing</p>
          </div>

          {/* ── Location / Map Panel ── */}
          {showMap && activeChat && (
            <div className={`mb-6 rounded-2xl overflow-hidden shadow-md border border-gray-100 bg-white ${
              fullscreen ? 'fixed inset-0 z-50 rounded-none border-none' : ''
            }`}>
              {/* Map toolbar */}
              <div className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    <span className="text-xs font-medium text-gray-600">You</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <span className="text-xs font-medium text-gray-600">{activeName.split(' ')[0]}</span>
                  </div>
                  {dist && (
                    <span className="text-xs font-semibold text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full">
                      {dist} apart
                    </span>
                  )}
                  {isTracking && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                      Broadcasting
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setFullscreen(f => !f)}
                    className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 transition-colors">
                    {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button onClick={() => { setShowMap(false); setFullscreen(false); haltTracking(); }}
                    className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Map itself */}
              <div style={{ height: fullscreen ? 'calc(100vh - 110px)' : '280px' }}>
                <MapContainer
                  center={myLoc ? [myLoc.lat, myLoc.lng] : partnerLoc ? [partnerLoc.lat, partnerLoc.lng] : [27.7172, 85.3240]}
                  zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                  />
                  {myTrail.length > 1 && (
                    <Polyline positions={myTrail}
                      pathOptions={{ color: '#f97316', weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }} />
                  )}
                  {partnerTrail.length > 1 && (
                    <Polyline positions={partnerTrail}
                      pathOptions={{ color: '#3b82f6', weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }} />
                  )}
                  {myLoc && partnerLoc && (
                    <Polyline positions={[[myLoc.lat, myLoc.lng], [partnerLoc.lat, partnerLoc.lng]]}
                      pathOptions={{ color: '#9ca3af', weight: 2, opacity: 0.5, dashArray: '6 8' }} />
                  )}
                  {myLoc && (
                    <Marker position={[myLoc.lat, myLoc.lng]} icon={myDot}>
                      <Popup><b className="text-xs">You</b></Popup>
                    </Marker>
                  )}
                  {partnerLoc && (
                    <Marker position={[partnerLoc.lat, partnerLoc.lng]} icon={partnerDot}>
                      <Popup><b className="text-xs">{activeName}</b></Popup>
                    </Marker>
                  )}
                  <MapController myLoc={myLoc} partnerLoc={partnerLoc} fs={fullscreen} />
                </MapContainer>
              </div>

              {/* Location action bar inside map panel */}
              <div className="bg-white border-t border-gray-100 px-4 py-3 flex items-center gap-2">
                <button onClick={shareOnce}
                  className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-orange-600 hover:bg-orange-50 px-3 py-2 rounded-xl transition-all">
                  <Navigation className="w-3.5 h-3.5" /> Share location once
                </button>
                <span className="w-px h-4 bg-gray-200" />
                {isTracking ? (
                  <button onClick={haltTracking}
                    className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-xl transition-all">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> Stop live tracking
                  </button>
                ) : (
                  <button onClick={beginTracking}
                    className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-orange-600 hover:bg-orange-50 px-3 py-2 rounded-xl transition-all">
                    <Radio className="w-3.5 h-3.5" /> Start live tracking
                  </button>
                )}
                <span className="text-xs text-gray-400 ml-auto hidden sm:block">
                  Sharing with <b className="text-gray-600">{activeName}</b>
                </span>
              </div>
            </div>
          )}

          {/* ── Tabs ── */}
          <div className="flex bg-white border border-gray-100 rounded-2xl p-1 mb-6 shadow-sm">
            {[
              { key: 'pending',  label: 'Pending',  count: pending.length },
              { key: 'accepted', label: 'Active',   count: accepted.length },
            ].map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  tab === t.key ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {t.label}
                {t.count > 0 && (
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    tab === t.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>{t.count}</span>
                )}
              </button>
            ))}
          </div>

          {/* ── Request list ── */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-3 border-orange-200 border-t-orange-500 rounded-full animate-spin" style={{ borderWidth: '3px' }} />
            </div>
          ) : (
            <>
              {tab === 'pending' && (
                pending.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-14 text-center">
                    <Inbox className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No pending requests</p>
                    <p className="text-gray-400 text-sm mt-1">New requests from tourists will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pending.map(r => <RequestCard key={r.id} req={r} isPending={true} />)}
                  </div>
                )
              )}
              {tab === 'accepted' && (
                accepted.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-14 text-center">
                    <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No active chats</p>
                    <p className="text-gray-400 text-sm mt-1">Accepted requests show up here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {accepted.map(r => <RequestCard key={r.id} req={r} isPending={false} />)}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}