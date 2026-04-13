// pages/TourDetail.jsx - Current Weather Only
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from '../../config/axiosConfig';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';
import TourReviews from '../tourist/TourReviews'; 

import { useAuth } from '../../context/AuthContext';

import {
  MapPin, Clock, Users, Star, ArrowLeft, Calendar, DollarSign, CloudSun,
  CheckCircle, XCircle, Phone, Mail, Cloud, CloudRain, Sun, CloudSnow,
  Wind, Droplets, ExternalLink, Search, Loader, List, ChevronLeft, ChevronRight
} from 'lucide-react';

import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// ── UTC-safe date helpers ─────────────────────────────────────────────────────
// Problem: new Date("2026-05-15") parses as UTC midnight → toLocaleDateString()
// in Nepal (+5:45) still shows May 15, BUT toISOString() after setHours(0,0,0,0)
// can shift the date backward. Always read date parts directly from UTC to avoid this.
const utcDateStr = (d) => {
  const dt = new Date(d);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatSlotDate = (d) => {
  const dt = new Date(d);
  return new Date(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate())
    .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// Today's local date as YYYY-MM-DD (local midnight, not UTC)
const localToday = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
};

const localDateStr = (d) => {
  // Use local date parts so displayed dates match what user sees
  const t = new Date(d);
  // Date string from server is UTC midnight — treat UTC date parts as the intended date
  return utcDateStr(t);
};

// ── Weather helpers ───────────────────────────────────────────────────────────
const getWeatherIcon = (description) => {
  const desc = description?.toLowerCase() || '';
  if (desc.includes('rain') || desc.includes('drizzle')) return CloudRain;
  if (desc.includes('snow')) return CloudSnow;
  if (desc.includes('cloud')) return Cloud;
  if (desc.includes('clear') || desc.includes('sun')) return Sun;
  return CloudSun;
};

const WeatherCard = ({ day, location }) => {
  const WeatherIcon = getWeatherIcon(day.description);
  return (
    <div className="bg-white rounded-xl p-6 text-center border-2 border-orange-500 shadow-lg">
      {location && <div className="text-sm font-semibold text-gray-600 mb-3">{location}</div>}
      <div className="font-bold text-lg text-gray-900 mb-2">Current Weather</div>
      <WeatherIcon className="w-16 h-16 mx-auto mb-4 text-orange-600" />
      <div className="text-4xl font-bold text-gray-900 mb-2">{Math.round(day.temp || day.temperature)}°C</div>
      <div className="text-sm text-gray-600 capitalize mb-4">{day.description}</div>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 rounded-lg p-3">
          <Droplets className="w-4 h-4 mx-auto mb-1 text-blue-600" />
          <div className="text-xs text-gray-600 mb-1">Humidity</div>
          <div className="font-semibold text-blue-700">{day.humidity}%</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3">
          <Wind className="w-4 h-4 mx-auto mb-1 text-green-600" />
          <div className="text-xs text-gray-600 mb-1">Wind</div>
          <div className="font-semibold text-green-700">{Math.round(day.windSpeed || day.wind_speed || 0)} km/h</div>
        </div>
      </div>
    </div>
  );
};

// ── Availability Calendar ─────────────────────────────────────────────────────
const AvailabilityCalendar = ({ availabilitySlots, selectedSlotId, onSelectSlot }) => {
  const todayStr = localToday();

  // Two days from now in YYYY-MM-DD local
  const twoDaysFromNow = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  })();

  // Only count CONFIRMED bookings — must match backend validation logic exactly
  const getSpotsLeft = (slot) => {
    const booked = (slot.bookings || [])
      .filter(b => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + (b.numberOfPeople || 0), 0);
    return slot.maxBookings - booked;
  };

  // Initial month = first future slot, or current month
  const firstSlot = availabilitySlots.find(s => utcDateStr(s.endDate) >= todayStr);
  const initDate = firstSlot ? new Date(firstSlot.startDate) : new Date();
  const [viewYear,  setViewYear]  = useState(initDate.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getUTCMonth());

  // Build a map: dateStr (YYYY-MM-DD from UTC parts) → slot info
  const buildDayMap = () => {
    const map = {};
    for (const slot of availabilitySlots) {
      // ✅ FIX: use UTC date parts to build the key — avoids timezone shift
      const startStr = utcDateStr(slot.startDate);
      const endStr   = utcDateStr(slot.endDate);
      const left     = getSpotsLeft(slot);
      const isFull   = left <= 0;
      const isPast   = endStr < todayStr;
      const isOngoing = startStr <= todayStr && endStr >= todayStr;
      const tooSoon  = startStr <= twoDaysFromNow;

      // Only the START DATE is bookable (tour departs that day)
      if (!isPast && !isOngoing && !tooSoon) {
        map[startStr] = isFull
          ? { status: 'full',      slot, spotsLeft: 0 }
          : { status: 'available', slot, spotsLeft: left };
      } else {
        map[startStr] = { status: 'unavailable', slot, spotsLeft: 0 };
      }

      // Mark interior days as 'occupied' (tour is running) — greyed, not bookable
      // Walk from day AFTER start to end (inclusive)
      const startD = new Date(Date.UTC(
        parseInt(startStr.slice(0,4)), parseInt(startStr.slice(5,7))-1, parseInt(startStr.slice(8,10))
      ));
      const endD = new Date(Date.UTC(
        parseInt(endStr.slice(0,4)), parseInt(endStr.slice(5,7))-1, parseInt(endStr.slice(8,10))
      ));
      const cursor = new Date(startD);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      while (cursor <= endD) {
        const key = utcDateStr(cursor);
        if (!map[key]) map[key] = { status: 'occupied', slot, spotsLeft: 0 };
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }
    return map;
  };

  const dayMap = buildDayMap();

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth     = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startDow        = firstDayOfMonth.getDay();

  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y=>y-1); } else setViewMonth(m=>m-1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y=>y+1); } else setViewMonth(m=>m+1); };
  const monthName = new Date(viewYear, viewMonth).toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const DOW = ['Su','Mo','Tu','We','Th','Fr','Sa'];

  const handleDayClick = (dateStr, info) => {
    if (!info || info.status !== 'available') return;
    if (info.slot) onSelectSlot(info.slot);
  };

  const getSelectedSlot = () => selectedSlotId ? availabilitySlots.find(s => s.id === selectedSlotId) : null;

  const isSelectedStart = (dateStr) => {
    const slot = getSelectedSlot();
    return slot ? utcDateStr(slot.startDate) === dateStr : false;
  };

  const isInSelectedRange = (dateStr) => {
    const slot = getSelectedSlot();
    if (!slot) return false;
    return dateStr >= utcDateStr(slot.startDate) && dateStr <= utcDateStr(slot.endDate);
  };

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
        <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-200 transition-colors">
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>
        <span className="font-bold text-gray-900 text-sm">{monthName}</span>
        <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-200 transition-colors">
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-100">
        {DOW.map(d => (
          <div key={d} className="text-center text-xs font-semibold text-gray-500 py-2">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-100">
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} className="bg-white h-10" />;

          // Build date string using LOCAL month/year (viewYear/viewMonth are local)
          // but use UTC comparison for slots. Since viewYear/viewMonth come from
          // UTC parts of the initDate, this is consistent.
          const dateStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          const info    = dayMap[dateStr];
          const inRange = isInSelectedRange(dateStr);
          const isStart = isSelectedStart(dateStr);
          const isToday = dateStr === todayStr;

          let cellClass = 'bg-white h-10 flex items-center justify-center text-sm relative ';
          let dotColor  = null;

          if (inRange && !isStart) cellClass += 'bg-orange-50 ';

          if (!info) {
            cellClass += 'text-gray-300 cursor-default';
          } else if (info.status === 'available') {
            if (isStart) {
              cellClass += 'bg-orange-500 text-white font-bold cursor-pointer rounded-full';
            } else {
              cellClass += 'text-gray-900 cursor-pointer hover:bg-orange-50 font-medium';
            }
            dotColor = isStart ? null : 'bg-green-500';
          } else if (info.status === 'full') {
            cellClass += 'text-gray-400 cursor-not-allowed';
            dotColor = 'bg-red-500';
          } else if (info.status === 'occupied') {
            cellClass += 'text-gray-400 cursor-default bg-orange-50/60';
          } else {
            cellClass += 'text-gray-300 cursor-default line-through';
          }

          if (isToday && !isStart) {
            cellClass += ' ring-2 ring-inset ring-orange-300 rounded-full';
          }

          return (
            <div
              key={dateStr}
              className={cellClass}
              onClick={() => handleDayClick(dateStr, info)}
              title={
                info?.status === 'available' ? `${info.spotsLeft} spot${info.spotsLeft!==1?'s':''} available`
                : info?.status === 'full' ? 'Fully booked'
                : ''
              }
            >
              {day}
              {dotColor && (
                <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${dotColor}`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-600">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />Available</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />Full</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-orange-50 border border-orange-200 inline-block" />Tour running</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />Selected</span>
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const TourDetail = () => {
  const { tourId } = useParams();
  const navigate   = useNavigate();
  const { user }   = useAuth();

  const [tour,    setTour]    = useState(null);
  const [loading, setLoading] = useState(true);

  const [centerWeather,        setCenterWeather]        = useState(null);
  const [searchLocation,       setSearchLocation]       = useState('');
  const [searchedWeather,      setSearchedWeather]      = useState(null);
  const [loadingCenterWeather, setLoadingCenterWeather] = useState(false);
  const [loadingSearch,        setLoadingSearch]        = useState(false);

  const [selectedSlot,   setSelectedSlot]   = useState(null);
  const [numberOfPeople, setNumberOfPeople] = useState(1);

  useEffect(() => {
    if (!user) navigate('/login', { state: { from: `/tours/${tourId}` } });
  }, [user, navigate, tourId]);

  const fetchTour = async () => {
    if (!tourId) { toast.error('Invalid tour link'); navigate('/tours'); return; }
    try {
      const res      = await axios.get(`/api/tours/${tourId}`);
      const tourData = res.data?.data?.tour || res.data?.tour || res.data?.data;
      setTour(tourData);
    } catch (err) {
      console.error('Tour fetch error:', err);
      toast.error('Failed to load tour');
      navigate('/tours');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (tourId) fetchTour(); }, [tourId]);

  useEffect(() => {
    if (!tour?.mapData?.center) return;
    const { lat, lng } = tour.mapData.center;
    setLoadingCenterWeather(true);
    axios.get('/api/weather', { params: { lat, lng } })
      .then(res => setCenterWeather(res.data?.data || res.data))
      .catch(() => {})
      .finally(() => setLoadingCenterWeather(false));
  }, [tour]);

  const handleWeatherSearch = async () => {
    if (!searchLocation.trim()) { toast.error('Please enter a location'); return; }
    setLoadingSearch(true);
    try {
      const res = await axios.get(`/api/weather/location/${searchLocation}`);
      setSearchedWeather(res.data?.data || res.data);
      toast.success(`Weather loaded for ${searchLocation}`);
    } catch { toast.error(`Could not find weather for "${searchLocation}"`); setSearchedWeather(null); }
    finally   { setLoadingSearch(false); }
  };

  // Only count CONFIRMED bookings — must match backend and BookingCheckout logic
  const getSpotsLeft = (slot) => {
    if (!slot) return 0;
    const booked = (slot.bookings || [])
      .filter(b => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + (b.numberOfPeople || 0), 0);
    // Also use spotsLeft from backend if bookings array isn't present (e.g. cached)
    if (!slot.bookings && slot.spotsLeft !== undefined) return slot.spotsLeft;
    return Math.max(0, slot.maxBookings - booked);
  };

  const spotsLeft = selectedSlot ? getSpotsLeft(selectedSlot) : 0;
  const maxPeople = selectedSlot
    ? Math.min(spotsLeft, tour?.maxGroupSize || 99)
    : (tour?.maxGroupSize || 99);

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
    const newMax = Math.min(getSpotsLeft(slot), tour?.maxGroupSize || 99);
    if (numberOfPeople > newMax) setNumberOfPeople(Math.max(1, newMax));
  };

  const handlePeopleChange = (val) => setNumberOfPeople(Math.max(1, Math.min(val, maxPeople)));

  const handleBookNow = () => {
    if (user?.role !== 'TOURIST') { toast.error('Only tourists can book tours'); return; }
    if (!selectedSlot)            { toast.error('Please select an available date from the calendar'); return; }
    if (spotsLeft <= 0)           { toast.error('This slot is fully booked'); return; }
    if (numberOfPeople > spotsLeft) { toast.error(`Only ${spotsLeft} spot${spotsLeft!==1?'s':''} available`); return; }

    // ✅ FIX: use UTC date parts for the start date string so it matches the actual date
    const startDateStr = utcDateStr(selectedSlot.startDate);

    navigate(`/tours/${tourId}/book`, {
      state: { preselectedDate: startDateStr, preselectedPeople: numberOfPeople, availabilityId: selectedSlot.id }
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!tour) return null;

  const totalPrice       = numberOfPeople * parseFloat(tour.price);
  const hasMapData       = tour.mapData?.center;
  const availabilitySlots = tour.availability || [];

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50">

        <div className="max-w-7xl mx-auto px-4 pt-6">
          <button onClick={() => navigate(-1)} className="flex items-center text-orange-600 font-semibold hover:text-orange-700 transition-colors">
            <ArrowLeft className="w-5 h-5 mr-1" /> Back
          </button>
        </div>

        {/* Hero */}
        <div className="relative h-[420px] mt-4">
          {tour.images?.[0] ? (
            <img src={tour.images[0]} alt={tour.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
              <MapPin className="w-32 h-32 text-white" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-7xl px-4 text-white">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 drop-shadow-lg">{tour.title}</h1>
            <div className="flex flex-wrap gap-6 text-sm">
              <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full"><MapPin className="w-4 h-4 mr-1" />{tour.destination}</span>
              <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full"><Clock className="w-4 h-4 mr-1" />{tour.duration} days</span>
              <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full"><Users className="w-4 h-4 mr-1" />Max {tour.maxGroupSize}</span>
              <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                <Star className="w-4 h-4 mr-1 text-yellow-400" />
                {tour.averageRating || 0} ({tour.reviewCount || 0} review{tour.reviewCount !== 1 ? 's' : ''})
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-3 gap-10">

          {/* LEFT */}
          <div className="lg:col-span-2 space-y-10">

            <section className="bg-white rounded-2xl p-8 shadow">
              <h2 className="text-2xl font-bold mb-4">Overview</h2>
              <p className="text-gray-700 leading-relaxed">{tour.description}</p>
            </section>

            {tour.itinerary && Array.isArray(tour.itinerary) && tour.itinerary.length > 0 && (
              <section className="bg-white rounded-2xl p-8 shadow">
                <h2 className="text-2xl font-bold mb-6 flex items-center"><List className="w-6 h-6 mr-2 text-orange-600" />Day-by-Day Itinerary</h2>
                <div className="space-y-6">
                  {tour.itinerary.map((day, index) => (
                    <div key={index} className="border-l-4 border-orange-500 pl-6 pb-6">
                      <div className="flex items-center mb-2">
                        <div className="bg-orange-100 text-orange-700 font-bold px-3 py-1 rounded-full text-sm">Day {day.day}</div>
                      </div>
                      {day.title && <h3 className="text-xl font-bold text-gray-900 mb-2">{day.title}</h3>}
                      {day.description && <p className="text-gray-700 mb-3">{day.description}</p>}
                      {day.activities?.length > 0 && (
                        <div>
                          <p className="font-semibold text-gray-800 mb-2">Activities:</p>
                          <ul className="list-disc list-inside space-y-1">
                            {day.activities.map((a, i) => a && <li key={i} className="text-gray-600">{a}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasMapData && (
              <section className="bg-gradient-to-br from-blue-50 to-sky-50 rounded-2xl p-8 shadow">
                <h2 className="text-2xl font-bold mb-6 flex items-center"><CloudSun className="w-6 h-6 mr-2 text-orange-600" />Weather Information</h2>
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-4">Current Weather at {tour.destination}</h3>
                  {loadingCenterWeather ? (
                    <div className="flex items-center justify-center py-8"><Loader className="w-8 h-8 text-blue-600 animate-spin" /></div>
                  ) : centerWeather ? <WeatherCard day={centerWeather} location={tour.destination} />
                  : <div className="text-center py-4 text-gray-500">Weather data unavailable</div>}
                </div>
                <div className="bg-white/50 backdrop-blur-sm rounded-xl p-6 border border-blue-200">
                  <h3 className="text-lg font-semibold mb-4">Search Weather by Location</h3>
                  <div className="flex gap-2 mb-4">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input type="text" value={searchLocation} onChange={e => setSearchLocation(e.target.value)}
                        onKeyPress={e => e.key==='Enter' && handleWeatherSearch()}
                        placeholder="Enter city name (e.g., Kathmandu, Pokhara)"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                    </div>
                    <button onClick={handleWeatherSearch} disabled={loadingSearch}
                      className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2">
                      {loadingSearch ? <><Loader className="w-5 h-5 animate-spin" />Loading...</> : 'Search'}
                    </button>
                  </div>
                  {searchedWeather && <WeatherCard day={searchedWeather} location={searchLocation} />}
                </div>
                <div className="mt-6 p-4 bg-white/50 backdrop-blur-sm rounded-lg border border-blue-200">
                  <p className="text-sm text-gray-700 flex items-start">
                    <CloudSun className="w-5 h-5 mr-2 text-blue-600 flex-shrink-0 mt-0.5" />
                    Weather in mountainous regions can change rapidly. Always bring appropriate gear and consult with your guide before departure.
                  </p>
                </div>
              </section>
            )}

            {hasMapData && (
              <section className="bg-white rounded-2xl p-8 shadow">
                <h2 className="text-2xl font-bold mb-6">Tour Route</h2>
                <div className="h-[400px] rounded-xl overflow-hidden border">
                  <MapContainer center={[tour.mapData.center.lat, tour.mapData.center.lng]} zoom={tour.mapData.zoom || 10} className="h-full w-full">
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[tour.mapData.center.lat, tour.mapData.center.lng]}><Popup>{tour.destination}</Popup></Marker>
                    {tour.mapData.markers?.map((marker, idx) => (
                      <Marker key={idx} position={[marker.lat, marker.lng]}>
                        <Popup><div><p className="font-semibold">{marker.label || `Stop ${idx+1}`}</p>{marker.description && <p className="text-sm text-gray-600">{marker.description}</p>}</div></Popup>
                      </Marker>
                    ))}
                    {tour.mapData.markers?.length > 1 && (
                      <Polyline positions={tour.mapData.markers.map(m => [m.lat, m.lng])} pathOptions={{ color: 'orange', weight: 3 }} />
                    )}
                  </MapContainer>
                </div>
              </section>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              <section className="bg-white rounded-2xl p-8 shadow">
                <h3 className="text-xl font-bold mb-4 flex items-center"><CheckCircle className="w-5 h-5 mr-2 text-green-600" />Included</h3>
                <ul className="space-y-2">
                  {tour.inclusions?.map((item, idx) => (
                    <li key={idx} className="text-gray-700 flex items-start"><span className="text-green-600 mr-2">✓</span>{item}</li>
                  ))}
                </ul>
              </section>
              <section className="bg-white rounded-2xl p-8 shadow">
                <h3 className="text-xl font-bold mb-4 flex items-center"><XCircle className="w-5 h-5 mr-2 text-red-600" />Not Included</h3>
                <ul className="space-y-2">
                  {tour.exclusions?.map((item, idx) => (
                    <li key={idx} className="text-gray-700 flex items-start"><span className="text-red-600 mr-2">✗</span>{item}</li>
                  ))}
                </ul>
              </section>
            </div>

            <TourReviews tourId={tourId} />

            {tour.guide && (
              <section className="bg-white rounded-2xl p-8 shadow">
                <h3 className="text-xl font-bold mb-4">Your Guide</h3>
                <div className="flex items-center gap-4 mb-4">
                  {tour.guide.profileImage
                    ? <img src={tour.guide.profileImage} alt={tour.guide.name} className="w-16 h-16 rounded-full object-cover" />
                    : <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center"><Users className="w-8 h-8 text-orange-600" /></div>}
                  <div className="flex-1">
                    <p className="font-bold text-lg">{tour.guide.name}</p>
                    <p className="text-sm text-gray-600">Professional Guide</p>
                  </div>
                  <button onClick={() => navigate(`/guide/public/${tour.guide.id}`)}
                    className="flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-600 px-4 py-2 rounded-lg font-semibold transition-colors">
                    <ExternalLink className="w-4 h-4" />View Profile
                  </button>
                </div>
                <div className="text-sm text-gray-600 space-y-2">
                  {tour.guide.email && <div className="flex items-center"><Mail className="w-4 h-4 mr-2 text-orange-600" />{tour.guide.email}</div>}
                  {tour.guide.phone && <div className="flex items-center"><Phone className="w-4 h-4 mr-2 text-orange-600" />{tour.guide.phone}</div>}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT – Booking sidebar */}
          <div className="sticky top-28 h-fit">
            <div className="bg-white rounded-2xl p-6 shadow-xl">
              <div className="text-center mb-5">
                <div className="flex justify-center items-center text-orange-600">
                  <DollarSign className="w-7 h-7" />
                  <span className="text-4xl font-extrabold">{tour.price}</span>
                </div>
                <span className="text-gray-500 text-sm">per person</span>
              </div>

              {user?.role === 'TOURIST' ? (
                <>
                  {availabilitySlots.length > 0 ? (
                    <div className="mb-5">
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                        <Calendar className="w-4 h-4 text-orange-600" />Select Tour Date
                      </label>
                      <AvailabilityCalendar
                        availabilitySlots={availabilitySlots}
                        selectedSlotId={selectedSlot?.id || null}
                        onSelectSlot={handleSelectSlot}
                      />
                      {selectedSlot ? (
                        <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-xl text-sm">
                          <p className="font-semibold text-orange-900">
                            ✓ {formatSlotDate(selectedSlot.startDate)} → {formatSlotDate(selectedSlot.endDate)}
                          </p>
                          <p className={`text-xs mt-0.5 font-medium ${spotsLeft <= 3 ? 'text-red-600' : 'text-green-700'}`}>
                            {spotsLeft} spot{spotsLeft !== 1 ? 's' : ''} remaining
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 mt-2 text-center">Click a green date to select your tour start</p>
                      )}
                    </div>
                  ) : (
                    <div className="mb-5 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800 text-center">
                      No available dates right now. Check back later.
                    </div>
                  )}

                  {selectedSlot && spotsLeft > 0 && (
                    <div className="mb-5">
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                        <Users className="w-4 h-4 text-orange-600" />Number of People
                      </label>
                      <div className="flex items-center gap-3">
                        <button onClick={() => handlePeopleChange(numberOfPeople - 1)} disabled={numberOfPeople <= 1}
                          className="w-10 h-10 rounded-full border-2 border-gray-300 flex items-center justify-center font-bold text-gray-700 hover:border-orange-500 hover:text-orange-600 disabled:opacity-30 transition-colors">−</button>
                        <input type="number" min="1" max={maxPeople} value={numberOfPeople}
                          onChange={e => handlePeopleChange(parseInt(e.target.value) || 1)}
                          className="flex-1 text-center px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 font-semibold text-lg" />
                        <button onClick={() => handlePeopleChange(numberOfPeople + 1)} disabled={numberOfPeople >= maxPeople}
                          className="w-10 h-10 rounded-full border-2 border-gray-300 flex items-center justify-center font-bold text-gray-700 hover:border-orange-500 hover:text-orange-600 disabled:opacity-30 transition-colors">+</button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 text-center">
                        Max {maxPeople} for this slot{maxPeople < tour.maxGroupSize ? ` (${spotsLeft} spots left)` : ''}
                      </p>
                    </div>
                  )}

                  {selectedSlot && (
                    <div className="flex justify-between font-semibold mb-5 pb-5 border-b text-gray-800">
                      <span>Total</span>
                      <span className="text-orange-600 text-lg">${totalPrice.toFixed(2)}</span>
                    </div>
                  )}

                  <button onClick={handleBookNow} disabled={!selectedSlot || spotsLeft <= 0}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-bold transition-colors shadow-lg hover:shadow-xl">
                    {!selectedSlot ? 'Select a Date to Book' : spotsLeft <= 0 ? 'Fully Booked' : 'Book Now'}
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <p className="text-gray-600 mb-4">Only tourists can book tours</p>
                  {user?.role === 'GUIDE' && <p className="text-sm text-gray-500">You are logged in as a guide</p>}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};

export default TourDetail;