import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, MapPin, LogOut } from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import TourMapEditor from './TourMapEditor';

const EditTour = () => {
  const { tourId } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [tourData, setTourData] = useState({
    title: '',
    description: '',
    destination: '',
    duration: '',
    price: '',
    maxGroupSize: '',
    difficulty: 'Easy',
    inclusions: [''],
    exclusions: [''],
    itinerary: [{ day: 1, title: '', description: '', activities: [''] }],
    images: [],
    mapData: null
  });

  useEffect(() => {
    fetchTourDetails();
  }, [tourId]);

  const fetchTourDetails = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/tours/${tourId}`);
      const tour = response.data.data.tour;
      
      console.log('Fetched tour:', tour);
      
      // Check if user owns this tour
      if (tour.guide.id !== user.id) {
        toast.error('You do not have permission to edit this tour');
        navigate('/guide/my-tours');
        return;
      }

      setTourData({
        title: tour.title,
        description: tour.description,
        destination: tour.destination,
        duration: tour.duration,
        price: tour.price,
        maxGroupSize: tour.maxGroupSize,
        difficulty: tour.difficulty,
        inclusions: tour.inclusions.length > 0 ? tour.inclusions : [''],
        exclusions: tour.exclusions.length > 0 ? tour.exclusions : [''],
        itinerary: tour.itinerary || [{ day: 1, title: '', description: '', activities: [''] }],
        images: tour.images || [],
        mapData: tour.mapData || null
      });
    } catch (error) {
      console.error('Failed to fetch tour:', error);
      toast.error(error.response?.data?.message || 'Failed to load tour details');
      navigate('/guide/my-tours');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setTourData({ ...tourData, [e.target.name]: e.target.value });
  };

  const handleArrayChange = (field, index, value) => {
    const newArray = [...tourData[field]];
    newArray[index] = value;
    setTourData({ ...tourData, [field]: newArray });
  };

  const addArrayItem = (field) => {
    setTourData({ ...tourData, [field]: [...tourData[field], ''] });
  };

  const removeArrayItem = (field, index) => {
    const newArray = tourData[field].filter((_, i) => i !== index);
    setTourData({ ...tourData, [field]: newArray });
  };

  const handleMapDataChange = (mapData) => {
    console.log('Map data updated:', mapData);
    setTourData({ ...tourData, mapData });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!tourData.mapData || !tourData.mapData.center) {
      toast.error('Please set the tour location on the map');
      return;
    }

    setSubmitting(true);
    
    try {
      console.log('Submitting tour update:', {
        ...tourData,
        inclusions: tourData.inclusions.filter(i => i.trim()),
        exclusions: tourData.exclusions.filter(e => e.trim())
      });

      const response = await axios.put(`/api/tours/${tourId}`, {
        ...tourData,
        inclusions: tourData.inclusions.filter(i => i.trim()),
        exclusions: tourData.exclusions.filter(e => e.trim())
      });
      
      console.log('Update response:', response.data);
      toast.success('Tour updated successfully! It will need admin re-verification.');
      navigate('/guide/my-tours');
    } catch (error) {
      console.error('Update tour error:', error);
      toast.error(error.response?.data?.message || 'Failed to update tour');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tour details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/guide/my-tours')}
              className="flex items-center text-gray-600 hover:text-orange-600 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to My Tours
            </button>
            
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

      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-yellow-800 font-medium">
            ⚠️ Note: Updating your tour will reset its verification status to "Pending" and require admin re-approval.
          </p>
        </div>

        <h1 className="text-3xl font-bold mb-6">Edit Tour</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Tour Title *</label>
                <input
                  type="text"
                  name="title"
                  value={tourData.title}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="e.g., Everest Base Camp Trek"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Destination *</label>
                <input
                  type="text"
                  name="destination"
                  value={tourData.destination}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="e.g., Kathmandu, Pokhara"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Duration (days) *</label>
                <input
                  type="number"
                  name="duration"
                  value={tourData.duration}
                  onChange={handleChange}
                  required
                  min="1"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Price per Person *</label>
                <input
                  type="number"
                  name="price"
                  value={tourData.price}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="USD"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Max Group Size *</label>
                <input
                  type="number"
                  name="maxGroupSize"
                  value={tourData.maxGroupSize}
                  onChange={handleChange}
                  required
                  min="1"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Difficulty *</label>
                <select
                  name="difficulty"
                  value={tourData.difficulty}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Challenging">Challenging</option>
                </select>
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-sm font-medium mb-2">Description *</label>
              <textarea
                name="description"
                value={tourData.description}
                onChange={handleChange}
                required
                rows="4"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                placeholder="Describe your tour..."
              />
            </div>
          </div>

          {/* Map Editor */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Tour Location & Route</h2>
            <TourMapEditor
              onMapDataChange={handleMapDataChange}
              initialDestination={tourData.destination}
              initialMapData={tourData.mapData}
            />
          </div>

          {/* Inclusions & Exclusions */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Inclusions & Exclusions</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">What's Included</label>
              {tourData.inclusions.map((item, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleArrayChange('inclusions', index, e.target.value)}
                    className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="e.g., Accommodation, Meals"
                  />
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('inclusions', index)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('inclusions')}
                className="mt-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Add Inclusion
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">What's Excluded</label>
              {tourData.exclusions.map((item, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleArrayChange('exclusions', index, e.target.value)}
                    className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="e.g., Personal expenses, Travel insurance"
                  />
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('exclusions', index)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('exclusions')}
                className="mt-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Add Exclusion
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 sticky bottom-4">
            <button
              type="button"
              onClick={() => navigate('/guide/my-tours')}
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Updating...
                </>
              ) : (
                'Update Tour'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTour;