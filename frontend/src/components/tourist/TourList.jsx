import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, MapPin, Sliders, ArrowLeft, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../layout/Layout';
import TourCard from '../tourist/TourCard';

/* ── Category definitions ────────────────────────────────────────────── */
const CATEGORIES = [
  { value: '',            label: 'All',        emoji: '🌐' },
  { value: 'HIKING',      label: 'Hiking',     emoji: '🥾' },
  { value: 'TREKKING',    label: 'Trekking',   emoji: '⛺' },
  { value: 'HISTORICAL',  label: 'Historical', emoji: '🏛️' },
  { value: 'CITY_TOUR',   label: 'City Tour',  emoji: '🏙️' },
  { value: 'CULTURAL',    label: 'Cultural',   emoji: '🎭' },
  { value: 'WILDLIFE',    label: 'Wildlife',   emoji: '🦁' },
  { value: 'ADVENTURE',   label: 'Adventure',  emoji: '🧗' },
  { value: 'WATER_SPORTS',label: 'Water Sports',emoji: '🚣' },
  { value: 'SPIRITUAL',   label: 'Spiritual',  emoji: '🕌' },
  { value: 'FOOD_TOUR',   label: 'Food Tour',  emoji: '🍜' },
  { value: 'PHOTOGRAPHY', label: 'Photography',emoji: '📷' },
  { value: 'OTHER',       label: 'Other',      emoji: '✨' },
];

const TourList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tours, setTours]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search:      searchParams.get('search')      || '',
    destination: searchParams.get('destination') || '',
    difficulty:  searchParams.get('difficulty')  || '',
    minPrice:    searchParams.get('minPrice')    || '',
    maxPrice:    searchParams.get('maxPrice')    || '',
    category:    searchParams.get('category')    || '',
  });

  /* ── Sync URL → filters when the URL changes externally ─────────── */
  useEffect(() => {
    setFilters({
      search:      searchParams.get('search')      || '',
      destination: searchParams.get('destination') || '',
      difficulty:  searchParams.get('difficulty')  || '',
      minPrice:    searchParams.get('minPrice')    || '',
      maxPrice:    searchParams.get('maxPrice')    || '',
      category:    searchParams.get('category')    || '',
    });
  }, [searchParams]);

  /* ── Fetch tours ─────────────────────────────────────────────────── */
  const fetchTours = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ verified: 'true' });
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      const res = await axios.get(`/api/tours?${params.toString()}`);
      setTours(res.data.data.tours);
    } catch {
      toast.error('Failed to load tours');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(fetchTours, 350);
    return () => clearTimeout(t);
  }, [fetchTours]);

  /* ── Filter helpers ──────────────────────────────────────────────── */
  const setCategory = (cat) => {
    const next = { ...filters, category: cat };
    setFilters(next);
    // also keep URL in sync so the back-button from dashboard works
    const p = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => { if (v) p.set(k, v); });
    setSearchParams(p, { replace: true });
  };

  const clearFilters = () => {
    const clean = { search: '', destination: '', difficulty: '', minPrice: '', maxPrice: '', category: '' };
    setFilters(clean);
    setSearchParams({}, { replace: true });
  };

  const activeFiltersCount = [
    filters.destination, filters.difficulty, filters.minPrice, filters.maxPrice
  ].filter(Boolean).length;

  /* ── UI ──────────────────────────────────────────────────────────── */
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">

        {/* Hero */}
        <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white py-16 shadow-lg">
          <div className="max-w-7xl mx-auto px-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-white/90 hover:text-white font-semibold mb-6 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-1" /> Back
            </button>

            <div className="text-center">
              <h1 className="text-5xl font-extrabold mb-4">Explore Nepal's Adventures</h1>
              <p className="text-orange-100 text-xl mb-8">
                Discover verified tours with experienced local guides
              </p>

              {/* Search bar */}
              <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-3 flex gap-2">
                <Search className="w-6 h-6 text-gray-400 ml-3 mt-4 flex-shrink-0" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={e => setFilters({ ...filters, search: e.target.value })}
                  placeholder="Search tours or destinations..."
                  className="flex-1 px-4 py-4 text-gray-900 focus:outline-none text-lg"
                />
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="relative bg-orange-600 hover:bg-orange-700 text-white px-6 py-4 rounded-xl font-semibold flex items-center transition-colors"
                >
                  <Sliders className="w-5 h-5 mr-2" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Category pill strip ─────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map(({ value, label, emoji }) => {
                const active = filters.category === value;
                return (
                  <button
                    key={value}
                    onClick={() => setCategory(value)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all whitespace-nowrap
                      ${active
                        ? 'bg-orange-600 border-orange-600 text-white shadow-md scale-105'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-orange-400 hover:text-orange-600'
                      }`}
                  >
                    <span>{emoji}</span>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">

          {/* Advanced filters panel */}
          {showFilters && (
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-100">
              <div className="flex justify-between mb-6">
                <h3 className="text-xl font-bold flex items-center">
                  <Filter className="w-5 h-5 mr-2 text-orange-600" /> Advanced Filters
                </h3>
                <button onClick={clearFilters} className="text-orange-600 font-semibold hover:text-orange-700 transition-colors flex items-center gap-1">
                  <X className="w-4 h-4" /> Clear All
                </button>
              </div>
              <div className="grid md:grid-cols-4 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Destination</label>
                  <input
                    placeholder="e.g. Pokhara"
                    value={filters.destination}
                    onChange={e => setFilters({ ...filters, destination: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Difficulty</label>
                  <select
                    value={filters.difficulty}
                    onChange={e => setFilters({ ...filters, difficulty: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none bg-white"
                  >
                    <option value="">All Difficulty</option>
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Challenging">Challenging</option>
                    <option value="Difficult">Difficult</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Min Price (USD)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={filters.minPrice}
                    onChange={e => setFilters({ ...filters, minPrice: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Max Price (USD)</label>
                  <input
                    type="number"
                    placeholder="Any"
                    value={filters.maxPrice}
                    onChange={e => setFilters({ ...filters, maxPrice: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Results header */}
          <div className="flex items-center justify-between mb-6">
            <p className="text-gray-600">
              {loading
                ? 'Loading...'
                : `${tours.length} tour${tours.length !== 1 ? 's' : ''} found${filters.category ? ` in ${CATEGORIES.find(c => c.value === filters.category)?.label || ''}` : ''}`
              }
            </p>
            {(filters.category || activeFiltersCount > 0) && (
              <button
                onClick={clearFilters}
                className="text-sm text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Clear filters
              </button>
            )}
          </div>

          {/* Results grid */}
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : tours.length === 0 ? (
            <div className="text-center bg-white p-16 rounded-2xl shadow-lg">
              <MapPin className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-2xl font-bold mb-2">No Tours Found</h3>
              <p className="text-gray-600 mb-6">Try adjusting your filters or search terms</p>
              <button
                onClick={clearFilters}
                className="bg-orange-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-orange-700 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {tours.map(tour => <TourCard key={tour.id} tour={tour} />)}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default TourList;