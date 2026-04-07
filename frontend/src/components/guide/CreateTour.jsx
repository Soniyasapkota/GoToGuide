import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Plus, Calendar, DollarSign, Users, Clock, Mountain, List } from 'lucide-react';
import TourMapEditor from './TourMapEditor';
import axios from '../../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';

const CreateTour = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    destination: '',
    duration: '',
    price: '',
    maxGroupSize: '',
    difficulty: 'Easy',
    category: 'OTHER',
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

  const imageInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (field, index, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };

  const addArrayItem = (field, defaultValue = '') => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], defaultValue]
    }));
  };

  const removeArrayItem = (field, index) => {
    if (formData[field].length === 1) {
      toast.error('Must have at least one item');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handleItineraryChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleActivityChange = (dayIndex, activityIndex, value) => {
    setFormData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex 
          ? { ...day, activities: day.activities.map((act, j) => j === activityIndex ? value : act) }
          : day
      )
    }));
  };

  const addItineraryDay = () => {
    setFormData(prev => ({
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
    if (formData.itinerary.length === 1) {
      toast.error('Must have at least one day in itinerary');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      itinerary: prev.itinerary
        .filter((_, i) => i !== index)
        .map((day, i) => ({ ...day, day: i + 1 }))
    }));
  };

  const addActivity = (dayIndex) => {
    setFormData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex ? { ...day, activities: [...day.activities, ''] } : day
      )
    }));
  };

  const removeActivity = (dayIndex, activityIndex) => {
    const day = formData.itinerary[dayIndex];
    if (day.activities.length === 1) {
      toast.error('Must have at least one activity per day');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      itinerary: prev.itinerary.map((day, i) => 
        i === dayIndex 
          ? { ...day, activities: day.activities.filter((_, j) => j !== activityIndex) }
          : day
      )
    }));
  };

  const handleAvailabilityChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      availability: prev.availability.map((avail, i) => 
        i === index ? { ...avail, [field]: value } : avail
      )
    }));
  };

  const addAvailabilitySlot = () => {
    setFormData(prev => ({
      ...prev,
      availability: [...prev.availability, { startDate: '', endDate: '', maxBookings: 1 }]
    }));
  };

  const removeAvailabilitySlot = (index) => {
    if (formData.availability.length === 1) {
      toast.error('Must have at least one availability slot');
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      availability: prev.availability.filter((_, i) => i !== index)
    }));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    if (formData.images.length + files.length > 10) {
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
        setFormData(prev => ({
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
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleMapDataChange = (mapData) => {
    setFormData(prev => {
      const newDestination = mapData.markers.length > 0 
        ? mapData.markers[0].label 
        : prev.destination;
      
      return {
        ...prev,
        mapData,
        destination: newDestination
      };
    });
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      navigate('/guide/dashboard');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.destination || !formData.duration || !formData.price) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.availability.some(slot => !slot.startDate || !slot.endDate)) {
      toast.error('Please complete all availability dates');
      return;
    }

    if (formData.images.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }

    setLoading(true);
    try {
      const tourData = {
        ...formData,
        duration: parseInt(formData.duration),
        price: parseFloat(formData.price),
        maxGroupSize: parseInt(formData.maxGroupSize),
        inclusions: formData.inclusions.filter(item => item.trim()),
        exclusions: formData.exclusions.filter(item => item.trim()),
        itinerary: formData.itinerary.map(day => ({
          ...day,
          activities: day.activities.filter(act => act.trim())
        })),
        images: formData.images,
        mapData: formData.mapData
      };

      const response = await axios.post('/api/tours', tourData);
      
      if (response.data.status === 'success') {
        toast.success('Tour created successfully! Waiting for admin approval.');
        setTimeout(() => {
          navigate('/guide/my-tours', { replace: true });
        }, 500);
      }
    } catch (error) {
      console.error('Create tour error:', error);
      toast.error(error.response?.data?.message || 'Failed to create tour');
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
              <Mountain className="w-8 h-8 mr-3 text-orange-600" />
              Create New Tour
            </h1>
            <p className="text-gray-600">Fill in the details to create an amazing tour experience</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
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
                    value={formData.title}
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
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="5"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Describe your tour in detail... You can use multiple paragraphs to organize your description."
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    💡 Tip: Use line breaks to separate different sections of your description for better readability.
                  </p>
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
                      value={formData.duration}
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
                      value={formData.price}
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
                      value={formData.maxGroupSize}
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
                      value={formData.difficulty}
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

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Tour Category *
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      required
                    >
                      <option value="HIKING">🥾 Hiking</option>
                      <option value="TREKKING">⛺ Trekking</option>
                      <option value="HISTORICAL">🏛️ Historical</option>
                      <option value="CITY_TOUR">🏙️ City Tour</option>
                      <option value="CULTURAL">🎭 Cultural</option>
                      <option value="WILDLIFE">🦁 Wildlife</option>
                      <option value="ADVENTURE">🧗 Adventure</option>
                      <option value="WATER_SPORTS">🚣 Water Sports</option>
                      <option value="SPIRITUAL">🕌 Spiritual</option>
                      <option value="FOOD_TOUR">🍜 Food Tour</option>
                      <option value="PHOTOGRAPHY">📷 Photography</option>
                      <option value="OTHER">✨ Other</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Location & Map Editor */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Location & Route Map</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Destination Name *
                </label>
                <input
                  type="text"
                  name="destination"
                  value={formData.destination}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="e.g., Pokhara, Everest Region"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  Use the map below to set route points. The first point will be your starting destination.
                </p>
              </div>

              <TourMapEditor 
                onMapDataChange={handleMapDataChange}
                initialDestination={formData.destination}
                initialCenter={formData.mapData.center}
                initialMarkers={formData.mapData.markers}
              />
            </div>

            {/* Availability */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Calendar className="w-5 h-5 mr-2 text-orange-600" />
                Availability
              </h2>

              {formData.availability.map((slot, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">Slot {index + 1}</h3>
                    {formData.availability.length > 1 && (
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
                      <label className="block text-sm font-medium text-gray-700 mb-2">Start Date *</label>
                      <input
                        type="date"
                        value={slot.startDate}
                        onChange={(e) => handleAvailabilityChange(index, 'startDate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">End Date *</label>
                      <input
                        type="date"
                        value={slot.endDate}
                        onChange={(e) => handleAvailabilityChange(index, 'endDate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Max Bookings *</label>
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
                Tour Images *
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
                {formData.images.map((image, index) => (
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
                    {index === 0 && (
                      <div className="absolute bottom-2 left-2 bg-orange-600 text-white text-xs px-2 py-1 rounded">
                        Cover Photo
                      </div>
                    )}
                  </div>
                ))}

                {formData.images.length < 10 && (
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
                {formData.images.length}/10 images uploaded. First image will be the cover photo. Max file size: 5MB per image.
              </p>
            </div>

            {/* Inclusions & Exclusions */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <List className="w-5 h-5 mr-2 text-orange-600" />
                Inclusions & Exclusions
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">✅ What's Included</h3>
                  <p className="text-sm text-gray-600 mb-3">List everything included in the tour price</p>
                  
                  {formData.inclusions.map((item, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleArrayChange('inclusions', index, e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="e.g., Accommodation in 3-star hotels"
                      />
                      {formData.inclusions.length > 1 && (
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
                  <h3 className="font-semibold text-gray-900 mb-3">❌ What's Excluded</h3>
                  <p className="text-sm text-gray-600 mb-3">List what tourists need to pay for separately</p>
                  
                  {formData.exclusions.map((item, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => handleArrayChange('exclusions', index, e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="e.g., International airfare"
                      />
                      {formData.exclusions.length > 1 && (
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
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Calendar className="w-5 h-5 mr-2 text-orange-600" />
                Day-by-Day Itinerary
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                Create a detailed itinerary for each day of the tour. Add activities as bullet points.
              </p>

              {formData.itinerary.map((day, dayIndex) => (
                <div key={dayIndex} className="border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-gray-900 text-lg">Day {day.day}</h3>
                    {formData.itinerary.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItineraryDay(dayIndex)}
                        className="text-red-600 hover:text-red-700 flex items-center gap-1 text-sm"
                      >
                        <X className="w-4 h-4" />
                        Remove Day
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Day Title</label>
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) => handleItineraryChange(dayIndex, 'title', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="e.g., Arrival in Kathmandu & City Tour"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Day Description</label>
                      <textarea
                        value={day.description}
                        onChange={(e) => handleItineraryChange(dayIndex, 'description', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Provide an overview of what happens on this day..."
                        rows="2"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Activities</label>
                      <p className="text-xs text-gray-500 mb-2">Add specific activities or highlights for this day</p>
                      
                      {day.activities.map((activity, actIndex) => (
                        <div key={actIndex} className="flex gap-2 mb-2">
                          <span className="text-orange-600 mt-2">•</span>
                          <input
                            type="text"
                            value={activity}
                            onChange={(e) => handleActivityChange(dayIndex, actIndex, e.target.value)}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            placeholder="e.g., Visit Pashupatinath Temple"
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
                        className="flex items-center text-orange-600 hover:text-orange-700 font-semibold text-sm mt-2"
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
                Add Another Day
              </button>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4 sticky bottom-4 bg-gradient-to-br from-orange-50 to-amber-50 py-4 -mx-4 px-4">
              <button
                type="button"
                onClick={handleCancel}
                disabled={loading}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-lg font-semibold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploadingImages}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center shadow-lg"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Creating Tour...
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 mr-2" />
                    Create Tour
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default CreateTour;