// pages/TourDetail.jsx - Current Weather Only
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

import {
  MapPin,
  Clock,
  Users,
  Star,
  ArrowLeft,
  Calendar,
  DollarSign,
  CloudSun,
  CheckCircle,
  XCircle,
  Phone,
  Mail,
  Cloud,
  CloudRain,
  Sun,
  CloudSnow,
  Wind,
  Droplets,
  LogOut,
  User as UserIcon,
  ExternalLink,
  Search,
  Loader,
  List
} from 'lucide-react';

import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Weather Icon Helper
const getWeatherIcon = (description) => {
  const desc = description?.toLowerCase() || '';
  if (desc.includes('rain') || desc.includes('drizzle')) return CloudRain;
  if (desc.includes('snow')) return CloudSnow;
  if (desc.includes('cloud')) return Cloud;
  if (desc.includes('clear') || desc.includes('sun')) return Sun;
  return CloudSun;
};

// Weather Card Component - Current Weather Only
const WeatherCard = ({ day, location }) => {
  const WeatherIcon = getWeatherIcon(day.description);

  return (
    <div className="bg-white rounded-xl p-6 text-center border-2 border-orange-500 shadow-lg">
      {location && <div className="text-sm font-semibold text-gray-600 mb-3">{location}</div>}
      <div className="font-bold text-lg text-gray-900 mb-2">Current Weather</div>
      
      <WeatherIcon className="w-16 h-16 mx-auto mb-4 text-orange-600" />
      
      <div className="text-4xl font-bold text-gray-900 mb-2">
        {Math.round(day.temp || day.temperature)}°C
      </div>
      
      <div className="text-sm text-gray-600 capitalize mb-4">
        {day.description}
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 rounded-lg p-3">
          <Droplets className="w-4 h-4 mx-auto mb-1 text-blue-600" />
          <div className="text-xs text-gray-600 mb-1">Humidity</div>
          <div className="font-semibold text-blue-700">{day.humidity}%</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3">
          <Wind className="w-4 h-4 mx-auto mb-1 text-green-600" />
          <div className="text-xs text-gray-600 mb-1">Wind</div>
          <div className="font-semibold text-green-700">
            {Math.round(day.windSpeed || day.wind_speed || 0)} km/h
          </div>
        </div>
      </div>
    </div>
  );
};

const TourDetail = () => {
  const { tourId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);

  // Weather states - Only current weather
  const [centerWeather, setCenterWeather] = useState(null);
  const [searchLocation, setSearchLocation] = useState('');
  const [searchedWeather, setSearchedWeather] = useState(null);
  const [loadingCenterWeather, setLoadingCenterWeather] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);

  const [booking, setBooking] = useState({ date: '', people: 1 });
  const [availableDates, setAvailableDates] = useState([]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) {
      navigate('/login', { state: { from: `/tours/${tourId}` } });
    }
  }, [user, navigate, tourId]);

  // Fetch Tour
  const fetchTour = async () => {
    if (!tourId) {
      toast.error('Invalid tour link');
      navigate('/tours');
      return;
    }

    try {
      const res = await axios.get(`/api/tours/${tourId}`);
      const tourData = res.data?.data?.tour || res.data?.tour || res.data?.data;
      setTour(tourData);
      
      // Process availability dates
      if (tourData.availability) {
        const dates = tourData.availability.map(slot => ({
          startDate: new Date(slot.startDate),
          endDate: new Date(slot.endDate),
          maxBookings: slot.maxBookings,
          currentBookings: slot.currentBookings || 0,
          isBooked: slot.isBooked || false
        }));
        setAvailableDates(dates);
      }
    } catch (err) {
      console.error('Tour fetch error:', err);
      toast.error('Failed to load tour');
      navigate('/tours');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tourId) fetchTour();
  }, [tourId]);

  // Fetch Weather for Tour Center - Only current weather
  useEffect(() => {
    if (!tour?.mapData?.center) return;

    const { lat, lng } = tour.mapData.center;

    const fetchCenterWeather = async () => {
      setLoadingCenterWeather(true);
      try {
        const res = await axios.get('/api/weather', {
          params: { lat, lng }
        });
        
        const weatherData = res.data?.data || res.data;
        setCenterWeather(weatherData);
      } catch (err) {
        console.error('Center weather error:', err);
        toast.error('Could not load current weather');
      } finally {
        setLoadingCenterWeather(false);
      }
    };

    fetchCenterWeather();
  }, [tour]);

  // Search Weather by Location Name
  const handleWeatherSearch = async () => {
    if (!searchLocation.trim()) {
      toast.error('Please enter a location');
      return;
    }

    setLoadingSearch(true);
    try {
      const res = await axios.get(`/api/weather/location/${searchLocation}`);
      const weatherData = res.data?.data || res.data;
      setSearchedWeather(weatherData);
      toast.success(`Weather loaded for ${searchLocation}`);
    } catch (err) {
      console.error('Search weather error:', err);
      toast.error(`Could not find weather for "${searchLocation}"`);
      setSearchedWeather(null);
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleWeatherSearch();
    }
  };

  // Check if a date is bookable (2 days before tour start, not during tour)
  const isDateBookable = (dateString) => {
    if (!dateString) return false;

    const selectedDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);

    // Must be at least 2 days from now
    const twoDaysFromNow = new Date(today);
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

    if (selectedDate < twoDaysFromNow) {
      return false;
    }

    // Check if date is in available slots and not during tour
    for (const slot of availableDates) {
      const startDate = new Date(slot.startDate);
      const endDate = new Date(slot.endDate);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);

      // Date must be on the start date, not during the tour
      if (selectedDate.getTime() === startDate.getTime()) {
        // Check if not fully booked
        if (slot.currentBookings >= slot.maxBookings) {
          return false;
        }
        return true;
      }

      // Cannot book during tour dates
      if (selectedDate > startDate && selectedDate <= endDate) {
        return false;
      }
    }

    return false;
  };

  // Get min and max dates for date input
  const getDateLimits = () => {
    const today = new Date();
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() + 2);

    let maxDate = null;
    if (availableDates.length > 0) {
      const lastSlot = availableDates.reduce((latest, slot) => {
        const slotStart = new Date(slot.startDate);
        return slotStart > latest ? slotStart : latest;
      }, new Date(0));
      maxDate = lastSlot;
    }

    return {
      min: minDate.toISOString().split('T')[0],
      max: maxDate ? maxDate.toISOString().split('T')[0] : null
    };
  };

  const handleDateChange = (dateString) => {
    if (!isDateBookable(dateString)) {
      toast.error('This date is not available for booking. Please select a valid start date at least 2 days in advance.');
      setBooking({ ...booking, date: '' });
      return;
    }
    setBooking({ ...booking, date: dateString });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!tour) return null;

  const totalPrice = booking.people * parseFloat(tour.price);
  const hasMapData = tour.mapData?.center;
  const dateLimits = getDateLimits();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/tours" className="text-gray-600 hover:text-orange-600 transition-colors">Browse Tours</Link>
            {user?.role === 'TOURIST' && (
              <>
                <Link to="/tourist/dashboard" className="text-gray-600 hover:text-orange-600 transition-colors">Dashboard</Link>
                <a href="#" className="text-gray-600 hover:text-orange-600 transition-colors">My Bookings</a>
              </>
            )}
            {user?.role === 'GUIDE' && (
              <>
                <Link to="/guide/dashboard" className="text-gray-600 hover:text-orange-600 transition-colors">Dashboard</Link>
                <Link to="/guide/my-tours" className="text-gray-600 hover:text-orange-600 transition-colors">My Tours</Link>
              </>
            )}
            <a href="#" className="text-gray-600 hover:text-orange-600 transition-colors">Profile</a>
          </nav>

          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
              <UserIcon className="w-4 h-4" />
              <span>{user?.name}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Back Button */}
      <div className="max-w-7xl mx-auto px-4 pt-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-orange-600 font-semibold hover:text-orange-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-1" />
          Back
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
            <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
              <MapPin className="w-4 h-4 mr-1" />
              {tour.destination}
            </span>
            <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
              <Clock className="w-4 h-4 mr-1" />
              {tour.duration} days
            </span>
            <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
              <Users className="w-4 h-4 mr-1" />
              Max {tour.maxGroupSize}
            </span>
            <span className="flex items-center bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
              <Star className="w-4 h-4 mr-1 text-yellow-400" />
              {tour.averageRating || 0} ({tour.reviewCount || 0})
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-3 gap-10">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-10">
          {/* Overview */}
          <section className="bg-white rounded-2xl p-8 shadow">
            <h2 className="text-2xl font-bold mb-4">Overview</h2>
            <p className="text-gray-700 leading-relaxed">
              {tour.description}
            </p>
          </section>

          {/* Itinerary */}
          {tour.itinerary && Array.isArray(tour.itinerary) && tour.itinerary.length > 0 && (
            <section className="bg-white rounded-2xl p-8 shadow">
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <List className="w-6 h-6 mr-2 text-orange-600" />
                Day-by-Day Itinerary
              </h2>
              <div className="space-y-6">
                {tour.itinerary.map((day, index) => (
                  <div key={index} className="border-l-4 border-orange-500 pl-6 pb-6">
                    <div className="flex items-center mb-2">
                      <div className="bg-orange-100 text-orange-700 font-bold px-3 py-1 rounded-full text-sm">
                        Day {day.day}
                      </div>
                    </div>
                    {day.title && (
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{day.title}</h3>
                    )}
                    {day.description && (
                      <p className="text-gray-700 mb-3">{day.description}</p>
                    )}
                    {day.activities && day.activities.length > 0 && (
                      <div>
                        <p className="font-semibold text-gray-800 mb-2">Activities:</p>
                        <ul className="list-disc list-inside space-y-1">
                          {day.activities.map((activity, actIndex) => (
                            activity && <li key={actIndex} className="text-gray-600">{activity}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Weather Section - Current Only */}
          {hasMapData && (
            <section className="bg-gradient-to-br from-blue-50 to-sky-50 rounded-2xl p-8 shadow">
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <CloudSun className="w-6 h-6 mr-2 text-orange-600" />
                Weather Information
              </h2>

              {/* Current Weather at Tour Center */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4">Current Weather at {tour.destination}</h3>
                {loadingCenterWeather ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader className="w-8 h-8 text-blue-600 animate-spin" />
                  </div>
                ) : centerWeather ? (
                  <WeatherCard day={centerWeather} location={tour.destination} />
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    Weather data unavailable
                  </div>
                )}
              </div>

              {/* Weather Search */}
              <div className="bg-white/50 backdrop-blur-sm rounded-xl p-6 border border-blue-200">
                <h3 className="text-lg font-semibold mb-4">Search Weather by Location</h3>
                <div className="flex gap-2 mb-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      onKeyPress={handleSearchKeyPress}
                      placeholder="Enter city name (e.g., Kathmandu, Pokhara)"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={handleWeatherSearch}
                    disabled={loadingSearch}
                    className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    {loadingSearch ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      'Search'
                    )}
                  </button>
                </div>

                {searchedWeather && (
                  <div>
                    <WeatherCard day={searchedWeather} location={searchLocation} />
                  </div>
                )}
              </div>

              {/* Weather Advisory */}
              <div className="mt-6 p-4 bg-white/50 backdrop-blur-sm rounded-lg border border-blue-200">
                <p className="text-sm text-gray-700 flex items-start">
                  <CloudSun className="w-5 h-5 mr-2 text-blue-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Weather in mountainous regions can change rapidly. Always bring appropriate gear and consult with your guide before departure.
                  </span>
                </p>
              </div>
            </section>
          )}

          {/* Map */}
          {hasMapData && (
            <section className="bg-white rounded-2xl p-8 shadow">
              <h2 className="text-2xl font-bold mb-6">Tour Route</h2>
              <div className="h-[400px] rounded-xl overflow-hidden border">
                <MapContainer
                  center={[tour.mapData.center.lat, tour.mapData.center.lng]}
                  zoom={tour.mapData.zoom || 10}
                  className="h-full w-full"
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[tour.mapData.center.lat, tour.mapData.center.lng]}>
                    <Popup>{tour.destination}</Popup>
                  </Marker>
                  {tour.mapData.markers?.map((marker, idx) => (
                    <Marker key={idx} position={[marker.lat, marker.lng]}>
                      <Popup>
                        <div>
                          <p className="font-semibold">{marker.label || `Stop ${idx + 1}`}</p>
                          {marker.description && <p className="text-sm text-gray-600">{marker.description}</p>}
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                  {tour.mapData.markers?.length > 1 && (
                    <Polyline
                      positions={tour.mapData.markers.map(m => [m.lat, m.lng])}
                      pathOptions={{ color: 'orange', weight: 3 }}
                    />
                  )}
                </MapContainer>
              </div>
            </section>
          )}

          {/* Inclusions / Exclusions */}
          <div className="grid md:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl p-8 shadow">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                Included
              </h3>
              <ul className="space-y-2">
                {tour.inclusions?.map((item, idx) => (
                  <li key={idx} className="text-gray-700 flex items-start">
                    <span className="text-green-600 mr-2">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white rounded-2xl p-8 shadow">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                <XCircle className="w-5 h-5 mr-2 text-red-600" />
                Not Included
              </h3>
              <ul className="space-y-2">
                {tour.exclusions?.map((item, idx) => (
                  <li key={idx} className="text-gray-700 flex items-start">
                    <span className="text-red-600 mr-2">✗</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Guide */}
          {tour.guide && (
            <section className="bg-white rounded-2xl p-8 shadow">
              <h3 className="text-xl font-bold mb-4">Your Guide</h3>
              <div className="flex items-center gap-4 mb-4">
                {tour.guide.profileImage ? (
                  <img 
                    src={tour.guide.profileImage} 
                    alt={tour.guide.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                    <Users className="w-8 h-8 text-orange-600" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-bold text-lg">{tour.guide.name}</p>
                  <p className="text-sm text-gray-600">Professional Guide</p>
                </div>
                <button
        onClick={() => navigate(`/guide/public/${tour.guide.id}`)}  
                  className="flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-600 px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Profile
                </button>
              </div>
              <div className="text-sm text-gray-600 space-y-2">
                {tour.guide.email && (
                  <div className="flex items-center">
                    <Mail className="w-4 h-4 mr-2 text-orange-600" />
                    {tour.guide.email}
                  </div>
                )}
                {tour.guide.phone && (
                  <div className="flex items-center">
                    <Phone className="w-4 h-4 mr-2 text-orange-600" />
                    {tour.guide.phone}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT – Booking */}
        <div className="sticky top-28 h-fit">
          <div className="bg-white rounded-2xl p-8 shadow-xl">
            <div className="text-center mb-6">
              <div className="flex justify-center items-center text-orange-600">
                <DollarSign className="w-7 h-7" />
                <span className="text-4xl font-extrabold">{tour.price}</span>
              </div>
              <span className="text-gray-500 text-sm">per person</span>
            </div>

            {user?.role === 'TOURIST' ? (
              <>
                {availableDates.length > 0 && (
                  <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-2">Available Dates:</p>
                    <ul className="text-xs text-blue-800 space-y-1">
                      {availableDates.map((slot, idx) => (
                        <li key={idx}>
                          {new Date(slot.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          {' - '}
                          {new Date(slot.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          <span className="ml-2 text-gray-600">
                            ({slot.maxBookings - slot.currentBookings} spots left)
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-semibold mb-1">Tour Start Date *</label>
                    <div className="relative">
                      <Calendar className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
                      <input
                        type="date"
                        value={booking.date}
                        onChange={(e) => handleDateChange(e.target.value)}
                        min={dateLimits.min}
                        max={dateLimits.max || undefined}
                        className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Must book at least 2 days in advance
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1">Number of People</label>
                    <input
                      type="number"
                      min="1"
                      max={tour.maxGroupSize}
                      value={booking.people}
                      onChange={(e) => setBooking({ ...booking, people: Number(e.target.value) })}
                      className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex justify-between font-semibold mb-6 pb-6 border-b">
                  <span>Total</span>
                  <span className="text-orange-600">${totalPrice.toFixed(2)}</span>
                </div>

                <button
          onClick={() => {
         if (user?.role === 'TOURIST') {
         navigate(`/tours/${tourId}/book`);
       } else {
        toast.error('Only tourists can book tours');
      }
     }}
       disabled={!booking.date || !isDateBookable(booking.date)}
        className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-bold transition-colors shadow-lg hover:shadow-xl">
        Book Now
        </button>
              </>
            ) : (
              <div className="text-center">
                <p className="text-gray-600 mb-4">Only tourists can book tours</p>
                {user?.role === 'GUIDE' && (
                  <p className="text-sm text-gray-500">You are logged in as a guide</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <MapPin className="w-6 h-6 text-orange-500" />
                <span className="text-xl font-bold">GoToGuide</span>
              </div>
              <p className="text-gray-400 text-sm">
                Connecting travelers with verified local guides for unforgettable experiences.
              </p>
            </div>

            <div>
              <h4 className="font-bold mb-3">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link to="/tours" className="hover:text-orange-500 transition-colors">Browse Tours</Link></li>
                <li><Link to="/" className="hover:text-orange-500 transition-colors">Home</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-3">Contact</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Kathmandu, Nepal</li>
                <li>+977 1234567890</li>
                <li>info@gotoguide.com</li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-6 text-center text-sm text-gray-400">
            © 2025 GoToGuide. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default TourDetail;