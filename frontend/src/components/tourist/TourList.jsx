// pages/TourList.jsx - Updated to use TourCard component
import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, MapPin, Sliders, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../layout/Layout';
import TourCard from '../tourist/TourCard';

const TourList = () => {
  const navigate = useNavigate();

  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    destination: '',
    difficulty: '',
    minPrice: '',
    maxPrice: ''
  });

  /* =========================
     Fetch Tours
  ========================= */
  const fetchTours = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();

      // Only show verified tours
      params.append('verified', 'true');

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const res = await axios.get(`/api/tours?${params.toString()}`);
      setTours(res.data.data.tours);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load tours');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  /* =========================
     Debounced Search
  ========================= */
  useEffect(() => {
    const timeout = setTimeout(fetchTours, 400);
    return () => clearTimeout(timeout);
  }, [fetchTours]);

  const clearFilters = () => {
    setFilters({
      search: '',
      destination: '',
      difficulty: '',
      minPrice: '',
      maxPrice: ''
    });
  };

  /* =========================
     UI
  ========================= */
  return (
    <Layout>
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      {/* Hero */}
      <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white py-16 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-white/90 hover:text-white font-semibold mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-1" />
            Back
          </button>

          <div className="text-center">
            <h1 className="text-5xl font-extrabold mb-4">
              Explore Nepal's Adventures
            </h1>
            <p className="text-orange-100 text-xl mb-8">
              Discover verified tours with experienced local guides
            </p>

            {/* Search Bar */}
            <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-3 flex gap-2">
              <Search className="w-6 h-6 text-gray-400 ml-3 mt-4" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
                placeholder="Search tours or destinations..."
                className="flex-1 px-4 py-4 text-gray-900 focus:outline-none text-lg"
              />
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-4 rounded-xl font-semibold flex items-center transition-colors"
              >
                <Sliders className="w-5 h-5 mr-2" />
                Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
            <div className="flex justify-between mb-6">
              <h3 className="text-xl font-bold flex items-center">
                <Filter className="w-5 h-5 mr-2 text-orange-600" />
                Filters
              </h3>
              <button
                onClick={clearFilters}
                className="text-orange-600 font-semibold hover:text-orange-700 transition-colors"
              >
                Clear All
              </button>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              <input
                placeholder="Destination"
                value={filters.destination}
                onChange={(e) =>
                  setFilters({ ...filters, destination: e.target.value })
                }
                className="px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
              />

              <select
                value={filters.difficulty}
                onChange={(e) =>
                  setFilters({ ...filters, difficulty: e.target.value })
                }
                className="px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
              >
                <option value="">All Difficulty</option>
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Challenging">Challenging</option>
                <option value="Difficult">Difficult</option>
              </select>

              <input
                type="number"
                placeholder="Min Price"
                value={filters.minPrice}
                onChange={(e) =>
                  setFilters({ ...filters, minPrice: e.target.value })
                }
                className="px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
              />

              <input
                type="number"
                placeholder="Max Price"
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters({ ...filters, maxPrice: e.target.value })
                }
                className="px-4 py-3 border-2 rounded-xl focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-gray-600">
            {loading ? 'Loading...' : `${tours.length} tour${tours.length !== 1 ? 's' : ''} found`}
          </p>
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tours.length === 0 ? (
          <div className="text-center bg-white p-16 rounded-2xl shadow-lg">
            <MapPin className="w-20 h-20 mx-auto text-gray-300 mb-4" />
            <h3 className="text-2xl font-bold mb-2">No Tours Found</h3>
            <p className="text-gray-600 mb-6">
              Try adjusting your filters or search terms
            </p>
            <button
              onClick={clearFilters}
              className="bg-orange-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-orange-700 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </div>
    </div>
    </Layout>
  );
};

export default TourList;