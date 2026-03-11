import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar, MapPin, DollarSign, Users, Heart, ArrowLeft, Sparkles,
  Loader, Clock, Hotel, Utensils, Map, AlertCircle, Download,
  CheckCircle, Info, ExternalLink, Sun, Cloud, CloudRain, Snowflake,
  Star, Globe, ChevronDown, Languages, Navigation
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';

// ─── Currency config (mirrors backend) ────────────────────────────────────────
const CURRENCIES = {
  USD: { symbol: '$',   name: 'US Dollar',         flag: '🇺🇸' },
  NPR: { symbol: 'रू',  name: 'Nepali Rupee',       flag: '🇳🇵' },
  EUR: { symbol: '€',   name: 'Euro',               flag: '🇪🇺' },
  GBP: { symbol: '£',   name: 'British Pound',      flag: '🇬🇧' },
  INR: { symbol: '₹',   name: 'Indian Rupee',       flag: '🇮🇳' },
  AUD: { symbol: 'A$',  name: 'Australian Dollar',  flag: '🇦🇺' },
  CAD: { symbol: 'C$',  name: 'Canadian Dollar',    flag: '🇨🇦' },
  CNY: { symbol: '¥',   name: 'Chinese Yuan',       flag: '🇨🇳' },
};

// ─── Season helpers ────────────────────────────────────────────────────────────
const SeasonIcon = ({ season }) => {
  const icons = {
    spring: <Sun className="w-4 h-4 text-yellow-500" />,
    summer: <CloudRain className="w-4 h-4 text-blue-500" />,
    autumn: <Sun className="w-4 h-4 text-orange-500" />,
    winter: <Snowflake className="w-4 h-4 text-sky-400" />
  };
  return icons[season] || <Sun className="w-4 h-4" />;
};

const RatingStars = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1,2,3,4,5].map(i => (
      <Star key={i} className={`w-3 h-3 ${i <= rating ? 'fill-orange-400 text-orange-400' : 'text-gray-300'}`} />
    ))}
  </div>
);

// ─── Google Maps link button ───────────────────────────────────────────────────
const MapLink = ({ url, label = 'Open in Maps', compact = false }) => {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-all font-medium group ${
        compact ? 'text-xs px-2 py-1' : 'text-sm px-3 py-1.5'
      }`}
    >
      <Navigation className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} group-hover:scale-110 transition-transform`} />
      {!compact && <span>{label}</span>}
      <ExternalLink className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} opacity-60`} />
    </a>
  );
};

// ─── WMO weather code → emoji ──────────────────────────────────────────────────
const weatherEmoji = (code) => {
  if (code === 0 || code === 1) return '☀️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 55) return '🌦️';
  if (code <= 65) return '🌧️';
  if (code <= 75) return '❄️';
  if (code <= 82) return '🌩️';
  return '⛈️';
};

// ─── Live Weather Widget ────────────────────────────────────────────────────────
const LiveWeatherWidget = ({ weather }) => {
  if (!weather) return null;
  return (
    <div className="flex items-center gap-3 bg-white border border-blue-200 rounded-xl px-4 py-3 shadow-sm">
      <span className="text-3xl">{weatherEmoji(weather.weatherCode)}</span>
      <div className="flex-1">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-gray-900">{weather.temperature}°C</span>
          <span className="text-sm text-gray-400">feels {weather.feelsLike}°C</span>
        </div>
        <div className="text-sm text-gray-600">{weather.condition}</div>
      </div>
      <div className="text-right text-xs text-gray-500 space-y-0.5">
        <div>💧 {weather.humidity}%</div>
        <div>💨 {weather.windSpeed} km/h</div>
        <div>🌂 {weather.precipitation}mm</div>
      </div>
    </div>
  );
};

// ─── Dynamic Season Card — fetches real weather from backend ──────────────────
const SeasonInfoCard = ({ destination, onWeatherLoaded }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!destination) return;
    setLoading(true);
    setError(false);
    setData(null);

    axios.get(`/api/trip-planner/weather/${encodeURIComponent(destination)}`)
      .then(res => {
        const d = res.data?.data;
        setData(d);
        if (onWeatherLoaded) onWeatherLoaded(d);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [destination]);

  if (loading) return (
    <div className="mt-4 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-5 h-5 bg-emerald-200 rounded-full"></div>
        <div className="h-4 bg-emerald-200 rounded w-48"></div>
        <div className="ml-auto h-6 w-28 bg-emerald-200 rounded-full"></div>
      </div>
      <div className="text-sm text-emerald-700 flex items-center gap-2">
        <Loader className="w-4 h-4 animate-spin" />
        Fetching live weather data from Open-Meteo…
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
        {[1,2,3,4].map(i => <div key={i} className="h-20 bg-emerald-100 rounded-xl"></div>)}
      </div>
    </div>
  );

  if (error) return (
    <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700 flex items-center gap-2">
      <AlertCircle className="w-4 h-4 flex-shrink-0" />
      Could not fetch live weather. Season info will be AI-generated during plan creation.
    </div>
  );

  const season = data?.seasonData;
  const weather = data?.currentWeather;
  const climate = data?.monthlyClimate;

  return (
    <div className="mt-4 space-y-3">
      {/* Live current weather */}
      {weather && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-semibold text-green-700 uppercase tracking-wide">Live weather in {destination} right now</span>
            <span className="ml-auto text-xs text-gray-400">via Open-Meteo</span>
          </div>
          <LiveWeatherWidget weather={weather} />
        </div>
      )}

      {/* AI-analyzed season data from real weather */}
      {season && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Sun className="w-5 h-5 text-emerald-600" />
            <h4 className="font-bold text-emerald-900">Best Time to Visit {destination}</h4>
            <span className="ml-auto bg-emerald-600 text-white text-xs font-semibold px-3 py-1 rounded-full">{season.best}</span>
          </div>
          {season.currentMonthAssessment && (
            <p className="text-xs text-emerald-700 mb-3 bg-emerald-100 rounded-lg px-3 py-1.5">
              📅 {season.currentMonthAssessment}
            </p>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(season.seasons).map(([s, info]) => (
              <div key={s} className={`p-3 rounded-xl border-2 ${info.rating >= 4 ? 'border-emerald-300 bg-white' : info.rating >= 3 ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
                <div className="flex items-center justify-between mb-1">
                  <SeasonIcon season={s} />
                  <RatingStars rating={info.rating} />
                </div>
                <div className="text-xs font-bold text-gray-800 capitalize">{s}</div>
                <div className="text-xs text-gray-500 mb-1">{info.months}</div>
                <div className="text-xs text-gray-600 leading-tight">{info.desc}</div>
              </div>
            ))}
          </div>
          {/* Climate extremes from real data */}
          {(season.rainiestMonth || season.hottestMonth) && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {season.hottestMonth  && <span className="bg-red-50 border border-red-200 text-red-700 px-2 py-1 rounded-full">🌡️ Hottest: {season.hottestMonth}</span>}
              {season.coldestMonth  && <span className="bg-blue-50 border border-blue-200 text-blue-700 px-2 py-1 rounded-full">🥶 Coldest: {season.coldestMonth}</span>}
              {season.rainiestMonth && <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-1 rounded-full">🌧️ Rainiest: {season.rainiestMonth}</span>}
              {season.driestMonth   && <span className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-2 py-1 rounded-full">☀️ Driest: {season.driestMonth}</span>}
            </div>
          )}
        </div>
      )}

      {/* Monthly climate bar chart */}
      {climate && climate.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Monthly Rainfall (mm) — real measured data</div>
          <div className="flex items-end gap-1 h-16">
            {climate.map((m) => {
              const maxPrecip = Math.max(...climate.map(c => c.totalPrecip || 0));
              const height = maxPrecip > 0 ? Math.round(((m.totalPrecip || 0) / maxPrecip) * 100) : 0;
              const isWet = (m.totalPrecip || 0) > 100;
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-1" title={`${m.monthName}: ${m.totalPrecip}mm`}>
                  <div
                    className={`w-full rounded-sm ${isWet ? 'bg-blue-400' : 'bg-emerald-400'} transition-all`}
                    style={{ height: `${Math.max(height, 4)}%` }}
                  ></div>
                  <span className="text-xs text-gray-400" style={{ fontSize: '9px' }}>{m.monthName.slice(0,1)}</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-400 rounded-sm inline-block"></span>Wet (&gt;100mm)</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-sm inline-block"></span>Dry</span>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main component ────────────────────────────────────────────────────────────
const TripPlanner = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [tripPlan, setTripPlan] = useState(null);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [destSearch, setDestSearch] = useState('');

  const [formData, setFormData] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    days: '',
    budget: '',
    travelStyle: '',
    interests: [],
    groupType: '',
    currency: 'USD'
  });

  // All 77 districts of Nepal grouped by province
  const NEPAL_DESTINATIONS = {
    'Province No. 1 (Koshi)': [
      'Bhojpur','Dhankuta','Ilam','Jhapa','Khotang','Morang','Okhaldhunga',
      'Panchthar','Sankhuwasabha','Solukhumbu','Sunsari','Taplejung','Terhathum','Udayapur'
    ],
    'Province No. 2 (Madhesh)': [
      'Bara','Dhanusha','Mahottari','Parsa','Rautahat','Saptari','Sarlahi','Siraha'
    ],
    'Bagmati Province': [
      'Bhaktapur','Chitwan','Dhading','Dolakha','Kavrepalanchok','Kathmandu',
      'Lalitpur','Makwanpur','Nuwakot','Ramechhap','Rasuwa','Sindhuli','Sindhupalchok'
    ],
    'Gandaki Province': [
      'Baglung','Gorkha','Kaski','Lamjung','Manang','Mustang','Myagdi',
      'Nawalpur','Parbat','Syangja','Tanahun'
    ],
    'Lumbini Province': [
      'Arghakhanchi','Banke','Bardiya','Dang','Eastern Rukum','Gulmi',
      'Kapilvastu','Nawalparasi West','Palpa','Pyuthan','Rolpa','Rupandehi'
    ],
    'Karnali Province': [
      'Dailekh','Dolpa','Humla','Jajarkot','Jumla','Kalikot','Mugu',
      'Salyan','Surkhet','Western Rukum'
    ],
    'Sudurpashchim Province': [
      'Achham','Baitadi','Bajhang','Bajura','Dadeldhura','Darchula',
      'Doti','Kailali','Kanchanpur'
    ]
  };

  const filteredDestinations = destSearch.trim()
    ? Object.entries(NEPAL_DESTINATIONS).reduce((acc, [province, districts]) => {
        const filtered = districts.filter(d => d.toLowerCase().includes(destSearch.toLowerCase()));
        if (filtered.length) acc[province] = filtered;
        return acc;
      }, {})
    : NEPAL_DESTINATIONS;


  const travelStyles = [
    { value: 'backpacker', emoji: '🎒', label: 'Backpacker', desc: 'Budget-friendly, hostels, local transport' },
    { value: 'mid-range',  emoji: '🏨', label: 'Mid-Range',  desc: 'Comfortable hotels, mix of experiences' },
    { value: 'luxury',     emoji: '✨', label: 'Luxury',     desc: 'Premium hotels, private transport, fine dining' }
  ];

  const interestOptions = [
    { value: 'culture',     emoji: '🏛️', label: 'Culture & Heritage' },
    { value: 'trekking',    emoji: '🥾', label: 'Trekking & Hiking' },
    { value: 'food',        emoji: '🍜', label: 'Food & Cuisine' },
    { value: 'nightlife',   emoji: '🎉', label: 'Nightlife' },
    { value: 'temples',     emoji: '🛕', label: 'Temples & Spirituality' },
    { value: 'adventure',   emoji: '🪂', label: 'Adventure Sports' },
    { value: 'nature',      emoji: '🌿', label: 'Nature & Wildlife' },
    { value: 'photography', emoji: '📸', label: 'Photography' }
  ];

  const groupTypes = [
    { value: 'solo',    emoji: '🧍', label: 'Solo' },
    { value: 'couple',  emoji: '💑', label: 'Couple' },
    { value: 'family',  emoji: '👨‍👩‍👧‍👦', label: 'Family' },
    { value: 'friends', emoji: '👥', label: 'Friends' }
  ];

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleGenerate = async () => {
    if (!formData.destination || !formData.days || !formData.budget || !formData.travelStyle) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (formData.interests.length === 0) {
      toast.error('Please select at least one interest');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post('/api/trip-planner/generate', formData);
      setTripPlan(response.data.data.tripPlan);
      setStep(3);
      toast.success('Trip plan generated! 🎉');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate trip plan');
    } finally {
      setLoading(false);
    }
  };

  // ── Currency picker ──────────────────────────────────────────────────────────
  const CurrencyPicker = () => (
    <div className="relative">
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        <Globe className="w-4 h-4 inline mr-2" />
        Currency
      </label>
      <button
        type="button"
        onClick={() => setCurrencyOpen(!currencyOpen)}
        className="w-full flex items-center justify-between px-4 py-3 border border-gray-300 rounded-lg bg-white hover:border-orange-400 focus:ring-2 focus:ring-orange-500 transition-colors"
      >
        <span className="flex items-center gap-2">
          <span className="text-lg">{CURRENCIES[formData.currency]?.flag}</span>
          <span className="font-medium">{CURRENCIES[formData.currency]?.name}</span>
          <span className="text-gray-500 text-sm">({CURRENCIES[formData.currency]?.symbol})</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${currencyOpen ? 'rotate-180' : ''}`} />
      </button>
      {currencyOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          {Object.entries(CURRENCIES).map(([code, info]) => (
            <button
              key={code}
              type="button"
              onClick={() => { setFormData(prev => ({ ...prev, currency: code, budget: '' })); setCurrencyOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-orange-50 transition-colors text-left ${formData.currency === code ? 'bg-orange-50 text-orange-700' : ''}`}
            >
              <span className="text-xl">{info.flag}</span>
              <span className="font-medium">{info.name}</span>
              <span className="ml-auto text-gray-500 text-sm font-mono">{code} ({info.symbol})</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // ── Step 1 ───────────────────────────────────────────────────────────────────
  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          <MapPin className="w-4 h-4 inline mr-2 text-orange-500" />
          Destination * <span className="font-normal text-gray-400 text-xs">— all 77 districts of Nepal</span>
        </label>

        {/* Search input */}
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search any district (e.g. Solukhumbu, Mustang, Pokhara…)"
            value={destSearch}
            onChange={(e) => setDestSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-t-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-400 bg-white"
          />
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          {destSearch && (
            <button onClick={() => setDestSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
          )}
        </div>

        {/* Selected value display / grouped select */}
        <select
          value={formData.destination}
          onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
          size={destSearch ? Math.min(10, Object.values(filteredDestinations).flat().length + Object.keys(filteredDestinations).length + 1) : 1}
          className={`w-full px-4 py-3 border border-gray-300 ${destSearch ? 'rounded-b-lg border-t-0' : 'rounded-b-lg'} focus:ring-2 focus:ring-orange-500 bg-white`}
        >
          <option value="">— select a district —</option>
          {Object.entries(filteredDestinations).map(([province, districts]) => (
            <optgroup key={province} label={`📍 ${province}`}>
              {districts.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </optgroup>
          ))}
        </select>

        {formData.destination && (
          <div className="mt-2 flex items-center gap-2 text-sm text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span>Selected: <strong>{formData.destination}</strong></span>
          </div>
        )}

        {formData.destination && <SeasonInfoCard destination={formData.destination} />}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            <Calendar className="w-4 h-4 inline mr-2" />
            Start Date
          </label>
          <input
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            min={new Date().toISOString().split('T')[0]}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            <Calendar className="w-4 h-4 inline mr-2" />
            End Date
          </label>
          <input
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            min={formData.startDate || new Date().toISOString().split('T')[0]}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          <Clock className="w-4 h-4 inline mr-2" />
          Number of Days *
        </label>
        <input
          type="number" min="1" max="30"
          value={formData.days}
          onChange={(e) => setFormData({ ...formData, days: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
          placeholder="e.g., 7"
        />
      </div>

      <CurrencyPicker />

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          <DollarSign className="w-4 h-4 inline mr-2" />
          Your Budget * <span className="font-normal text-gray-400 text-xs">— total trip budget</span>
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm select-none">
            {CURRENCIES[formData.currency]?.symbol}
          </span>
          <input
            type="text"
            value={formData.budget}
            onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
            placeholder={({
              USD: 'e.g. 1500 or 1000–2500',
              NPR: 'e.g. 200000 or 150000–300000',
              EUR: 'e.g. 1200 or 800–2000',
              GBP: 'e.g. 1000 or 700–1800',
              INR: 'e.g. 120000 or 80000–200000',
              AUD: 'e.g. 2000 or 1500–3500',
              CAD: 'e.g. 1800 or 1200–3000',
              CNY: 'e.g. 10000 or 7000–18000',
            })[formData.currency] || 'e.g. 1500'}
            className="w-full pl-9 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-400"
          />
        </div>
        <p className="mt-1.5 text-xs text-gray-400">
          Write a single amount or a range — the AI will plan accordingly
        </p>
      </div>

      <button
        onClick={() => { if (!formData.destination || !formData.days || !formData.budget) { toast.error('Please fill destination, days, and budget'); return; } setStep(2); }}
        className="w-full bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white py-4 rounded-xl font-bold text-lg transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
      >
        Continue to Preferences →
      </button>
    </div>
  );

  // ── Step 2 ───────────────────────────────────────────────────────────────────
  const renderStep2 = () => (
    <div className="space-y-8">
      {/* Travel Style */}
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">Travel Style *</label>
        <div className="grid md:grid-cols-3 gap-4">
          {travelStyles.map(style => (
            <button
              key={style.value}
              onClick={() => setFormData({ ...formData, travelStyle: style.value })}
              className={`p-5 border-2 rounded-2xl text-left transition-all transform hover:-translate-y-1 ${
                formData.travelStyle === style.value
                  ? 'border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md'
                  : 'border-gray-200 hover:border-orange-300 hover:shadow-sm'
              }`}
            >
              <div className="text-3xl mb-3">{style.emoji}</div>
              <div className="font-bold text-gray-900 mb-1">{style.label}</div>
              <div className="text-sm text-gray-500">{style.desc}</div>
              {formData.travelStyle === style.value && (
                <CheckCircle className="w-5 h-5 text-orange-500 mt-2" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Interests */}
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">
          <Heart className="w-4 h-4 inline mr-2 text-red-500" />
          Interests * <span className="normal-case font-normal text-gray-500">(select all that apply)</span>
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {interestOptions.map(interest => (
            <button
              key={interest.value}
              onClick={() => handleInterestToggle(interest.value)}
              className={`p-4 border-2 rounded-xl text-center transition-all transform hover:-translate-y-0.5 ${
                formData.interests.includes(interest.value)
                  ? 'border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md'
                  : 'border-gray-200 hover:border-orange-300'
              }`}
            >
              <div className="text-2xl mb-1.5">{interest.emoji}</div>
              <div className="text-xs font-semibold text-gray-800 leading-tight">{interest.label}</div>
              {formData.interests.includes(interest.value) && (
                <CheckCircle className="w-4 h-4 text-orange-500 mx-auto mt-1" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Group Type */}
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">
          <Users className="w-4 h-4 inline mr-2" />
          Group Type *
        </label>
        <div className="grid grid-cols-4 gap-3">
          {groupTypes.map(group => (
            <button
              key={group.value}
              onClick={() => setFormData({ ...formData, groupType: group.value })}
              className={`p-5 border-2 rounded-2xl text-center transition-all transform hover:-translate-y-0.5 ${
                formData.groupType === group.value
                  ? 'border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md'
                  : 'border-gray-200 hover:border-orange-300'
              }`}
            >
              <div className="text-3xl mb-2">{group.emoji}</div>
              <div className="text-sm font-semibold text-gray-800">{group.label}</div>
              {formData.groupType === group.value && (
                <CheckCircle className="w-4 h-4 text-orange-500 mx-auto mt-1" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => setStep(1)}
          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
        >
          ← Back
        </button>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 disabled:from-gray-400 disabled:to-gray-300 text-white py-4 rounded-xl font-bold text-lg transition-all shadow-lg flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              <span>Crafting your journey…</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Generate Trip Plan</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  // ── Loading overlay ──────────────────────────────────────────────────────────
  const LoadingScreen = () => (
    <div className="text-center py-20">
      <div className="relative w-24 h-24 mx-auto mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-orange-100 animate-pulse"></div>
        <div className="absolute inset-0 rounded-full border-4 border-t-orange-500 animate-spin"></div>
        <Sparkles className="w-10 h-10 text-orange-500 absolute inset-0 m-auto" />
      </div>
      <h3 className="text-2xl font-bold text-gray-900 mb-3">Crafting Your Perfect Journey</h3>
      <p className="text-gray-500 max-w-sm mx-auto">Our AI is building a personalized {formData.days}-day itinerary for {formData.destination}. This takes about 30 seconds…</p>
      <div className="mt-8 flex justify-center gap-2">
        {['Finding best spots', 'Checking restaurants', 'Planning routes'].map((t, i) => (
          <div key={t} className="flex items-center gap-2 bg-orange-50 text-orange-700 text-sm px-3 py-1.5 rounded-full" style={{ animationDelay: `${i * 0.3}s` }}>
            <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
            {t}
          </div>
        ))}
      </div>
    </div>
  );

  // ── Trip Plan display ────────────────────────────────────────────────────────
  const renderTripPlan = () => {
    if (!tripPlan) return null;
    const currSymbol = tripPlan.currency?.symbol || CURRENCIES[formData.currency]?.symbol || '$';

    return (
      <div className="space-y-8">

        {/* ── Hero banner ─────────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white rounded-3xl p-8 shadow-2xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold mb-2">{tripPlan.tripTitle}</h1>
                <p className="text-orange-100 leading-relaxed">{tripPlan.overview}</p>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-2xl px-4 py-2 text-center ml-4 flex-shrink-0">
                <div className="text-2xl font-bold">{formData.days}</div>
                <div className="text-xs text-orange-100">days</div>
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              {[
                { icon: MapPin, label: 'Destination', val: formData.destination },
                { icon: DollarSign, label: 'Budget', val: `${CURRENCIES[formData.currency]?.flag} ${formData.budget}` },
                { icon: Users, label: 'Group', val: formData.groupType.charAt(0).toUpperCase() + formData.groupType.slice(1) },
                { icon: Globe, label: 'Currency', val: `${CURRENCIES[formData.currency]?.symbol} ${formData.currency}` }
              ].map(({ icon: Icon, label, val }) => (
                <div key={label} className="bg-white/15 backdrop-blur-sm rounded-xl p-3">
                  <Icon className="w-5 h-5 mb-1 opacity-80" />
                  <div className="font-bold text-sm truncate">{val}</div>
                  <div className="text-xs text-orange-100">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Season Banner ────────────────────────────────────────────────────── */}
        {tripPlan.seasonData && (
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                <Sun className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-emerald-900">Perfect Season to Visit {formData.destination}</h3>
                <p className="text-sm text-emerald-700">Best time: <span className="font-semibold">{tripPlan.seasonData.best}</span></p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(tripPlan.seasonData.seasons).map(([season, info]) => (
                <div key={season} className={`rounded-xl p-3 border-2 ${info.rating >= 4 ? 'border-emerald-300 bg-white' : info.rating >= 3 ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <SeasonIcon season={season} />
                    <RatingStars rating={info.rating} />
                  </div>
                  <div className="font-bold text-xs text-gray-800 capitalize mb-0.5">{season}</div>
                  <div className="text-xs text-gray-500 mb-1">{info.months}</div>
                  <div className="text-xs text-gray-600 leading-tight">{info.desc}</div>
                </div>
              ))}
            </div>
            {tripPlan.bestTimeToVisit && (
              <p className="mt-4 text-sm text-emerald-800 bg-emerald-100 rounded-lg px-4 py-2">
                🌿 {tripPlan.bestTimeToVisit}
              </p>
            )}
          </div>
        )}

        {/* ── Budget Breakdown ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-5 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-green-600" />
            Budget Breakdown <span className="text-sm font-normal text-gray-400">({CURRENCIES[formData.currency]?.name})</span>
          </h2>
          <div className="grid md:grid-cols-2 gap-3 mb-4">
            {[
              { label: '🏨 Accommodation', val: tripPlan.budgetBreakdown?.accommodation },
              { label: '🍽️ Food', val: tripPlan.budgetBreakdown?.food },
              { label: '🎯 Activities', val: tripPlan.budgetBreakdown?.activities },
              { label: '🚗 Transport', val: tripPlan.budgetBreakdown?.transportation }
            ].map(({ label, val }) => (
              <div key={label} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <span className="text-gray-700 font-medium">{label}</span>
                <span className="font-bold text-gray-900">{val}</span>
              </div>
            ))}
          </div>
          <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-200 rounded-xl">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">Total Estimated Cost</span>
              <span className="text-2xl font-extrabold text-orange-600">{tripPlan.budgetBreakdown?.total}</span>
            </div>
          </div>
        </div>

        {/* ── Day-by-Day Itinerary ─────────────────────────────────────────────── */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <Calendar className="w-7 h-7 text-orange-600" />
            Day-by-Day Itinerary
          </h2>

          <div className="space-y-6">
            {(tripPlan.days || []).map((day, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
                {/* Day header */}
                <div className="bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/25 rounded-full flex items-center justify-center text-white font-extrabold text-xl">
                      {day.day}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{day.title}</h3>
                      <p className="text-orange-100 text-sm">{day.theme}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Activities */}
                  <div className="space-y-3">
                    {(day.activities || []).map((activity, actIndex) => (
                      <div key={actIndex} className="border border-gray-100 rounded-xl p-4 hover:border-orange-200 hover:shadow-sm transition-all group">
                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-orange-100 transition-colors">
                            <Clock className="w-7 h-7 text-orange-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                              <div>
                                <span className="text-xs font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">{activity.time}</span>
                                <h4 className="text-lg font-bold text-gray-900 mt-1">{activity.title}</h4>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <div className="text-sm text-gray-400">{activity.duration}</div>
                                <div className="text-lg font-bold text-green-600">{activity.cost}</div>
                              </div>
                            </div>
                            <p className="text-gray-600 text-sm mb-3">{activity.description}</p>
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-1 text-sm text-gray-500">
                                <MapPin className="w-3.5 h-3.5 text-orange-400" />
                                <span className="truncate">{activity.location}</span>
                              </div>
                              <MapLink url={activity.googleMapsUrl} label="Open in Maps" />
                            </div>
                            {activity.tips && (
                              <div className="mt-3 flex items-start gap-2 p-3 bg-sky-50 border border-sky-200 rounded-lg">
                                <Info className="w-4 h-4 text-sky-500 mt-0.5 flex-shrink-0" />
                                <span className="text-xs text-sky-800">{activity.tips}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Meals */}
                  <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
                    <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Utensils className="w-5 h-5 text-amber-600" />
                      Meal Recommendations
                    </h4>
                    <div className="grid md:grid-cols-3 gap-4">
                      {['breakfast','lunch','dinner'].map(mealType => {
                        const meal = day.meals?.[mealType];
                        const emojis = { breakfast: '☕', lunch: '🍽️', dinner: '🌙' };
                        return (
                          <div key={mealType} className="bg-white rounded-lg p-3 border border-amber-100">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-gray-500 uppercase">{emojis[mealType]} {mealType}</span>
                              {meal?.googleMapsUrl && <MapLink url={meal.googleMapsUrl} compact />}
                            </div>
                            <div className="font-semibold text-gray-900 text-sm">{meal?.restaurant || meal}</div>
                            {meal?.description && <p className="text-xs text-gray-500 mt-1">{meal.description}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accommodation */}
                  {day.accommodation && (
                    <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                      <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <Hotel className="w-5 h-5 text-blue-600" />
                        Tonight's Stay
                      </h4>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-gray-900">{day.accommodation.name}</span>
                            {day.accommodation.googleMapsUrl && (
                              <MapLink url={day.accommodation.googleMapsUrl} label="Find on Maps" />
                            )}
                          </div>
                          <div className="text-sm text-gray-500 mt-0.5">{day.accommodation.type} · {day.accommodation.location}</div>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {(day.accommodation.amenities || []).map(a => (
                              <span key={a} className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">{a}</span>
                            ))}
                          </div>
                          {day.accommodation.bookingTip && (
                            <p className="text-xs text-blue-700 mt-2 italic">💡 {day.accommodation.bookingTip}</p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-extrabold text-blue-700">{day.accommodation.priceRange}</div>
                          <div className="text-xs text-gray-400">per night</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Nepali Phrases ───────────────────────────────────────────────────── */}
        {tripPlan.nepaliPhrases && tripPlan.nepaliPhrases.length > 0 && (
          <div className="bg-gradient-to-br from-red-50 to-pink-50 border-2 border-red-200 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Languages className="w-6 h-6 text-red-600" />
              Useful Nepali Phrases
              <span className="text-sm font-normal text-gray-500 ml-1">— connect with locals!</span>
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {tripPlan.nepaliPhrases.map((p, i) => (
                <div key={i} className="bg-white rounded-xl p-4 border border-red-100 hover:border-red-300 transition-colors">
                  <div className="text-lg font-bold text-red-700">{p.phrase}</div>
                  <div className="text-sm text-gray-700 font-medium mt-0.5">{p.meaning}</div>
                  <div className="text-xs text-gray-400 mt-1 font-mono">/{p.pronunciation}/</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Info grid ────────────────────────────────────────────────────────── */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Packing */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">📦 Packing List</h3>
            <ul className="space-y-2">
              {(tripPlan.packingList || []).map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-gray-700 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Safety */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">⚠️ Safety Tips</h3>
            <ul className="space-y-2">
              {(tripPlan.safetyTips || []).map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          {/* Local Customs */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">🙏 Local Customs</h3>
            <ul className="space-y-2">
              {(tripPlan.localCustoms || []).map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                  <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                  {c}
                </li>
              ))}
            </ul>
          </div>

          {/* Emergency */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">🚨 Emergency Contacts</h3>
            <div className="space-y-2">
              {(tripPlan.emergencyContacts || []).map((contact, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-red-50 rounded-xl hover:bg-red-100 transition-colors">
                  <span className="font-medium text-gray-900 text-sm">{contact.name}</span>
                  <a href={`tel:${contact.number}`} className="font-bold text-red-600 text-sm hover:underline">{contact.number}</a>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={() => { setStep(1); setTripPlan(null); }}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
          >
            🔄 Create New Plan
          </button>
          <button
            onClick={() => navigate('/tourist/dashboard')}
            className="flex-1 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white py-4 rounded-xl font-bold transition-all shadow-lg"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={() => step === 1 ? navigate(-1) : step === 3 ? setStep(2) : setStep(1)}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6 font-medium group"
          >
            <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back
          </button>

          {/* Page header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-400 rounded-2xl mb-4 shadow-lg">
              <Sparkles className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">AI Trip Planner</h1>
            <p className="text-gray-500 text-lg">Let AI craft your perfect Nepal adventure</p>
          </div>

          {/* Progress */}
          {step < 3 && (
            <div className="flex items-center justify-center mb-10">
              {[1, 2].map((s, i) => (
                <div key={s} className="flex items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold transition-all ${
                    step >= s ? 'bg-orange-600 text-white shadow-lg shadow-orange-200' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 absolute translate-y-7">
                    {s === 1 ? 'Details' : 'Preferences'}
                  </div>
                  {i === 0 && (
                    <div className="w-32 h-1.5 mx-3 rounded-full bg-gray-200 overflow-hidden">
                      <div className={`h-full bg-orange-500 transition-all duration-500 ${step >= 2 ? 'w-full' : 'w-0'}`} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Content card */}
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-8">
              {loading && step !== 3 ? <LoadingScreen /> : (
                <>
                  {step === 1 && renderStep1()}
                  {step === 2 && renderStep2()}
                  {step === 3 && renderTripPlan()}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default TripPlanner;