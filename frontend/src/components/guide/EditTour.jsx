import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  ArrowLeft, 
  Upload, 
  X, 
  Plus, 
  Calendar, 
  DollarSign, 
  Users, 
  Clock, 
  Mountain 
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import TourMapEditor from './TourMapEditor';
import Layout from '../../components/layout/Layout';

const EditTour = () => {
  const { tourId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [hasActiveBookings, setHasActiveBookings] = useState(false);
  const imageInputRef = useRef(null);
  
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
    mapData: {
      center: { lat: 27.7172, lng: 85.324 },
      markers: [],
      zoom: 13
    },
    availability: [{ startDate: '', endDate: '', maxBookings: 1 }]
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

      // Block major edits if there are confirmed or pending bookings
      const activeBookings = tour.bookings?.some(
        b => b.status === 'CONFIRMED' || b.status === 'PENDING'
      );
      setHasActiveBookings(activeBookings);

      setTourData({
        title: tour.title,
        description: tour.description,
        destination: tour.destination,
        duration: tour.duration,
        price: tour.price,
        maxGroupSize: tour.maxGroupSize,
        difficulty: tour.difficulty,
        inclusions: tour.inclusions?.length > 0 ? tour.inclusions : [''],
        exclusions: tour.exclusions?.length > 0 ? tour.exclusions : [''],
        itinerary: tour.itinerary?.length > 0 
          ? tour.itinerary 
          : [{ day: 1, title: '', description: '', activities: [''] }],
        images: tour.images || [],
        mapData: tour.mapData || {
          center: { lat: 27.7172, lng: 85.324 },
          markers: [],
          zoom: 13
        },
        availability: tour.availability?.length > 0
          ? tour.availability.map(slot => ({
              startDate: slot.startDate ? new Date(slot.startDate).toISOString().split('T')[0] : '',
              endDate: slot.endDate ? new Date(slot.endDate).toISOString().split('T')[0] : '',
              maxBookings: slot.maxBookings || 1
            }))
          : [{ startDate: '', endDate: '', maxBookings: 1 }]
      });
    } catch (error) {
      console.error('Failed to fetch tour:', error);
      toast.error(error.response?.data?.message || 'Failed to load tour details');
      navigate('/guide/my-tours');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTourData(prev => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (field, index, value) => {
    setTourData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };

  const addArrayItem = (field, defaultValue = '') => {
    setTourData(prev => ({
      ...prev,
      [field]: [...prev[field], defaultValue]
    }));
  };

  const removeArrayItem = (field, index) => {
    setTourData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handleItineraryChange = (index, field, value) => {
    setTourData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleActivityChange = (dayIndex, activityIndex, value) => {
    setTourData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex 
          ? { ...day, activities: day.activities.map((act, j) => j === activityIndex ? value : act) }
          : day
      )
    }));
  };

  const addItineraryDay = () => {
    setTourData(prev => ({
      ...prev,
      itinerary: [...prev.itinerary, {
        day: prev.itinerary.length + 1,
        title: '',
        description: '',
        activities: ['']
      }]
    }));
  };

  const removeItineraryDay = (index) => {
    if (tourData.itinerary.length === 1) {
      toast.error('Must have at least one day in itinerary');
      return;
    }
    
    setTourData(prev => ({
      ...prev,
      itinerary: prev.itinerary
        .filter((_, i) => i !== index)
        .map((day, i) => ({ ...day, day: i + 1 }))
    }));
  };

  const addActivity = (dayIndex) => {
    setTourData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex ? { ...day, activities: [...day.activities, ''] } : day
      )
    }));
  };

  const removeActivity = (dayIndex, activityIndex) => {
    setTourData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex 
          ? { ...day, activities: day.activities.filter((_, j) => j !== activityIndex) }
          : day
      )
    }));
  };

  const handleAvailabilityChange = (index, field, value) => {
    setTourData(prev => ({
      ...prev,
      availability: prev.availability.map((avail, i) => 
        i === index ? { ...avail, [field]: value } : avail
      )
    }));
  };

  const addAvailabilitySlot = () => {
    setTourData(prev => ({
      ...prev,
      availability: [...prev.availability, { startDate: '', endDate: '', maxBookings: 1 }]
    }));
  };

  const removeAvailabilitySlot = (index) => {
    if (tourData.availability.length === 1) {
      toast.error('Must have at least one availability slot');
      return;
    }
    
    setTourData(prev => ({
      ...prev,
      availability: prev.availability.filter((_, i) => i !== index)
    }));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    if (tourData.images.length + files.length > 10) {
      toast.error('Maximum 10 images allowed');
      return;
    }

    setUploadingImages(true);
    
    try {
      const formDataObj = new FormData();
      files.forEach(file => {
        formDataObj.append('images', file);
      });

      const response = await axios.post('/api/upload/tour-images', formDataObj, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.status === 'success') {
        setTourData(prev => ({
          ...prev,
          images: [...prev.images, ...response.data.data.images]
        }));
        toast.success(`${files.length} image(s) uploaded successfully`);
      }
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload images');
    } finally {
      setUploadingImages(false);
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  };

  const removeImage = (index) => {
    setTourData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleMapDataChange = (mapData) => {
    setTourData(prev => ({
      ...prev,
      mapData,
      destination: mapData.markers.length > 0 
        ? mapData.markers[0].label 
        : prev.destination
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!tourData.title || !tourData.description || !tourData.destination) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (tourData.availability.some(slot => !slot.startDate || !slot.endDate)) {
      toast.error('Please complete all availability dates');
      return;
    }

    if (tourData.images.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }

    if (hasActiveBookings) {
      toast.error('Cannot edit tour details while confirmed or pending bookings exist. Only availability slots can be changed.');
      return;
    }

    setSubmitting(true);
    
    try {
      const updateData = {
        ...tourData,
        duration: parseInt(tourData.duration),
        price: parseFloat(tourData.price),
        maxGroupSize: parseInt(tourData.maxGroupSize),
        inclusions: tourData.inclusions.filter(item => item.trim()),
        exclusions: tourData.exclusions.filter(item => item.trim()),
        itinerary: tourData.itinerary.map(day => ({
          ...day,
          activities: day.activities.filter(act => act.trim())
        }))
      };

      console.log('Submitting update:', updateData);

      const response = await axios.put(`/api/tours/${tourId}`, updateData);
      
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
      <Layout>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading tour details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Warning Banner */}
          {hasActiveBookings ? (
            <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-800 font-semibold mb-1">
                🔒 Tour details are locked — active bookings exist
              </p>
              <p className="text-sm text-red-700">
                Customers have confirmed or pending bookings on this tour. To protect them, major details (title, price, description, itinerary, etc.) cannot be edited. You can still add or manage availability slots below.
              </p>
            </div>
          ) : (
            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-yellow-800 font-medium">
                ⚠️ Note: Updating major tour details will reset verification status to "Pending" and require admin re-approval.
              </p>
            </div>
          )}

          {/* Back Button */}
          <button
            onClick={() => navigate('/guide/my-tours')}
            className="flex items-center text-gray-600 hover:text-orange-600 mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to My Tours
          </button>

          <h1 className="text-3xl font-bold text-gray-900 mb-8">Edit Tour</h1>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Major fields locked when active bookings exist */}
            <fieldset disabled={hasActiveBookings} className={hasActiveBookings ? 'opacity-60 pointer-events-none' : ''}>
            {/* Basic Information */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Mountain className="w-5 h-5 mr-2 text-orange-600" />
                Basic Information
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tour Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={tourData.title}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="e.g., Everest Base Camp Trek"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    name="description"
                    value={tourData.description}
                    onChange={handleInputChange}
                    rows="5"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Describe your tour in detail..."
                    required
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Duration (days) *
                    </label>
                    <input
                      type="number"
                      name="duration"
                      value={tourData.duration}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <DollarSign className="w-4 h-4 inline mr-1" />
                      Price (USD) *
                    </label>
                    <input
                      type="number"
                      name="price"
                      value={tourData.price}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <Users className="w-4 h-4 inline mr-1" />
                      Max Group Size *
                    </label>
                    <input
                      type="number"
                      name="maxGroupSize"
                      value={tourData.maxGroupSize}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Difficulty Level *
                    </label>
                    <select
                      name="difficulty"
                      value={tourData.difficulty}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      required
                    >
                      <option value="Easy">Easy</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Challenging">Challenging</option>
                      <option value="Difficult">Difficult</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Location & Map */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Location & Route Map</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Destination Name *
                </label>
                <input
                  type="text"
                  name="destination"
                  value={tourData.destination}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="e.g., Pokhara, Everest Region"
                  required
                />
              </div>

              <TourMapEditor 
                onMapDataChange={handleMapDataChange}
                initialDestination={tourData.destination}
                initialMapData={tourData.mapData}
              />
            </div>

            </fieldset>{/* end locked major fields */}

            {/* Availability */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Calendar className="w-5 h-5 mr-2 text-orange-600" />
                Availability
              </h2>

              {tourData.availability.map((slot, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">Slot {index + 1}</h3>
                    {tourData.availability.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAvailabilitySlot(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                      <input
                        type="date"
                        value={slot.startDate}
                        onChange={(e) => handleAvailabilityChange(index, 'startDate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                      <input
                        type="date"
                        value={slot.endDate}
                        onChange={(e) => handleAvailabilityChange(index, 'endDate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Max Bookings</label>
                      <input
                        type="number"
                        value={slot.maxBookings}
                        onChange={(e) => handleAvailabilityChange(index, 'maxBookings', parseInt(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        min="1"
                        required
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addAvailabilitySlot}
                className="flex items-center text-orange-600 hover:text-orange-700 font-semibold"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Availability Slot
              </button>
            </div>

            {/* Images */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Upload className="w-5 h-5 mr-2 text-orange-600" />
                Images *
              </h2>

              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                multiple
                className="hidden"
                disabled={uploadingImages}
              />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {tourData.images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={image}
                      alt={`Tour ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {tourData.images.length < 10 && (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={uploadingImages}
                    className="h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-orange-500 transition-colors disabled:opacity-50"
                  >
                    {uploadingImages ? (
                      <>
                        <div className="w-8 h-8 border-2 border-orange-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                        <span className="text-sm text-gray-600">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <span className="text-sm text-gray-600">Add Images</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="text-sm text-gray-500">
                {tourData.images.length}/10 images. Max file size: 5MB per image.
              </p>
            </div>

            {/* Inclusions & Exclusions */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Inclusions & Exclusions</h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">What's Included</h3>
                  {tourData.inclusions.map((item, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleArrayChange('inclusions', index, e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="e.g., Accommodation"
                      />
                      {tourData.inclusions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeArrayItem('inclusions', index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addArrayItem('inclusions')}
                    className="flex items-center text-orange-600 hover:text-orange-700 font-semibold text-sm mt-2"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Inclusion
                  </button>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">What's Excluded</h3>
                  {tourData.exclusions.map((item, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleArrayChange('exclusions', index, e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="e.g., Personal expenses"
                      />
                      {tourData.exclusions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeArrayItem('exclusions', index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addArrayItem('exclusions')}
                    className="flex items-center text-orange-600 hover:text-orange-700 font-semibold text-sm mt-2"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Exclusion
                  </button>
                </div>
              </div>
            </div>

            {/* Itinerary */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Day-by-Day Itinerary</h2>

              {tourData.itinerary.map((day, dayIndex) => (
                <div key={dayIndex} className="border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-gray-900">Day {day.day}</h3>
                    {tourData.itinerary.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItineraryDay(dayIndex)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={day.title}
                      onChange={(e) => handleItineraryChange(dayIndex, 'title', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Day title (e.g., Arrival in Kathmandu)"
                    />

                    <textarea
                      value={day.description}
                      onChange={(e) => handleItineraryChange(dayIndex, 'description', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Day description"
                      rows="2"
                    />

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Activities</label>
                      {day.activities.map((activity, actIndex) => (
                        <div key={actIndex} className="flex gap-2 mb-2">
                          <input
                            type="text"
                            value={activity}
                            onChange={(e) => handleActivityChange(dayIndex, actIndex, e.target.value)}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            placeholder="Activity (e.g., Visit Pashupatinath Temple)"
                          />
                          {day.activities.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeActivity(dayIndex, actIndex)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addActivity(dayIndex)}
                        className="flex items-center text-orange-600 hover:text-orange-700 font-semibold text-sm"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add Activity
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addItineraryDay}
                className="flex items-center text-orange-600 hover:text-orange-700 font-semibold"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Day
              </button>
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-4 sticky bottom-4">
              <button
                type="button"
                onClick={() => navigate('/guide/my-tours')}
                disabled={submitting}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-lg font-semibold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingImages || hasActiveBookings}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Updating...
                  </>
                ) : hasActiveBookings ? (
                  '🔒 Details Locked (Active Bookings)'
                ) : (
                  'Update Tour'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default EditTour;