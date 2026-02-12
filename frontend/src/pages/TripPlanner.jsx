import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar, MapPin, DollarSign, Users, Heart, ArrowLeft, Sparkles,
  Loader, Clock, Hotel, Utensils, Map, AlertCircle, Download,
  CheckCircle, Info
} from 'lucide-react';
import axios from '../config/axiosConfig';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';

const TripPlanner = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [tripPlan, setTripPlan] = useState(null);

  const [formData, setFormData] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    days: '',
    budget: '',
    travelStyle: '',
    interests: [],
    groupType: ''
  });

  const destinations = [
    'Kathmandu', 'Pokhara', 'Chitwan', 'Lumbini', 'Nagarkot',
    'Bhaktapur', 'Patan', 'Bandipur', 'Gorkha', 'Mustang'
  ];

  const budgetRanges = [
    { value: '$500-1000', label: '$500 - $1,000 (Budget)' },
    { value: '$1000-2500', label: '$1,000 - $2,500 (Mid-range)' },
    { value: '$2500-5000', label: '$2,500 - $5,000 (Comfortable)' },
    { value: '$5000+', label: '$5,000+ (Luxury)' }
  ];

  const travelStyles = [
    { value: 'backpacker', label: '🎒 Backpacker', desc: 'Budget-friendly, hostels, local transport' },
    { value: 'mid-range', label: '🏨 Mid-Range', desc: 'Comfortable hotels, mix of experiences' },
    { value: 'luxury', label: '✨ Luxury', desc: 'Premium hotels, private transport, fine dining' }
  ];

  const interestOptions = [
    { value: 'culture', label: '🏛️ Culture & Heritage', icon: '🏛️' },
    { value: 'trekking', label: '🥾 Trekking & Hiking', icon: '🥾' },
    { value: 'food', label: '🍜 Food & Cuisine', icon: '🍜' },
    { value: 'nightlife', label: '🎉 Nightlife', icon: '🎉' },
    { value: 'temples', label: '🛕 Temples & Spirituality', icon: '🛕' },
    { value: 'adventure', label: '🪂 Adventure Sports', icon: '🪂' },
    { value: 'nature', label: '🌿 Nature & Wildlife', icon: '🌿' },
    { value: 'photography', label: '📸 Photography', icon: '📸' }
  ];

  const groupTypes = [
    { value: 'solo', label: '🧍 Solo Traveler' },
    { value: 'couple', label: '💑 Couple' },
    { value: 'family', label: '👨‍👩‍👧‍👦 Family' },
    { value: 'friends', label: '👥 Friends' }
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
    // Validation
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
      toast.success('Trip plan generated successfully!');
    } catch (error) {
      console.error('Generate trip error:', error);
      toast.error(error.response?.data?.message || 'Failed to generate trip plan');
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Basic Details
  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          <MapPin className="w-4 h-4 inline mr-2" />
          Destination *
        </label>
        <select
          value={formData.destination}
          onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
        >
          <option value="">Select destination...</option>
          {destinations.map(dest => (
            <option key={dest} value={dest}>{dest}</option>
          ))}
        </select>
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
          type="number"
          min="1"
          max="30"
          value={formData.days}
          onChange={(e) => setFormData({ ...formData, days: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
          placeholder="e.g., 7"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          <DollarSign className="w-4 h-4 inline mr-2" />
          Budget Range *
        </label>
        <select
          value={formData.budget}
          onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
        >
          <option value="">Select budget...</option>
          {budgetRanges.map(budget => (
            <option key={budget.value} value={budget.value}>{budget.label}</option>
          ))}
        </select>
      </div>

      <button
        onClick={() => setStep(2)}
        className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-xl font-semibold transition-colors"
      >
        Continue to Preferences
      </button>
    </div>
  );

  // Step 2: Preferences
  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-4">
          Travel Style *
        </label>
        <div className="grid md:grid-cols-3 gap-4">
          {travelStyles.map(style => (
            <button
              key={style.value}
              onClick={() => setFormData({ ...formData, travelStyle: style.value })}
              className={`p-4 border-2 rounded-xl text-left transition-all ${
                formData.travelStyle === style.value
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:border-orange-300'
              }`}
            >
              <div className="text-2xl mb-2">{style.label.split(' ')[0]}</div>
              <div className="font-semibold">{style.label.split(' ').slice(1).join(' ')}</div>
              <div className="text-sm text-gray-600 mt-1">{style.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-4">
          <Heart className="w-4 h-4 inline mr-2" />
          Interests * (Select at least one)
        </label>
        <div className="grid md:grid-cols-2 gap-3">
          {interestOptions.map(interest => (
            <button
              key={interest.value}
              onClick={() => handleInterestToggle(interest.value)}
              className={`p-4 border-2 rounded-lg text-left transition-all ${
                formData.interests.includes(interest.value)
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:border-orange-300'
              }`}
            >
              <span className="text-xl mr-2">{interest.icon}</span>
              <span className="font-medium">{interest.label.split(' ').slice(1).join(' ')}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-4">
          <Users className="w-4 h-4 inline mr-2" />
          Group Type *
        </label>
        <div className="grid md:grid-cols-4 gap-3">
          {groupTypes.map(group => (
            <button
              key={group.value}
              onClick={() => setFormData({ ...formData, groupType: group.value })}
              className={`p-4 border-2 rounded-lg text-center transition-all ${
                formData.groupType === group.value
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:border-orange-300'
              }`}
            >
              <div className="text-2xl mb-1">{group.label.split(' ')[0]}</div>
              <div className="font-medium text-sm">{group.label.split(' ').slice(1).join(' ')}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => setStep(1)}
          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-semibold transition-colors flex items-center justify-center"
        >
          {loading ? (
            <>
              <Loader className="w-5 h-5 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              Generate Trip Plan
            </>
          )}
        </button>
      </div>
    </div>
  );

  // Step 3: Trip Plan Display
  const renderTripPlan = () => (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl p-8">
        <h1 className="text-3xl font-bold mb-2">{tripPlan.tripTitle}</h1>
        <p className="text-orange-100">{tripPlan.overview}</p>
        
        <div className="grid md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
            <MapPin className="w-6 h-6 mb-2" />
            <div className="font-semibold">{formData.destination}</div>
            <div className="text-sm text-orange-100">Destination</div>
          </div>
          <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
            <Calendar className="w-6 h-6 mb-2" />
            <div className="font-semibold">{formData.days} Days</div>
            <div className="text-sm text-orange-100">Duration</div>
          </div>
          <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
            <DollarSign className="w-6 h-6 mb-2" />
            <div className="font-semibold">{formData.budget}</div>
            <div className="text-sm text-orange-100">Budget</div>
          </div>
          <div className="bg-white/20 rounded-lg p-4 backdrop-blur-sm">
            <Users className="w-6 h-6 mb-2" />
            <div className="font-semibold capitalize">{formData.groupType}</div>
            <div className="text-sm text-orange-100">Travel Type</div>
          </div>
        </div>
      </div>

      {/* Budget Breakdown */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
          <DollarSign className="w-6 h-6 mr-2 text-green-600" />
          Budget Breakdown
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">🏨 Accommodation</span>
            <span className="font-semibold">{tripPlan.budgetBreakdown.accommodation}</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">🍽️ Food</span>
            <span className="font-semibold">{tripPlan.budgetBreakdown.food}</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">🎯 Activities</span>
            <span className="font-semibold">{tripPlan.budgetBreakdown.activities}</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">🚗 Transportation</span>
            <span className="font-semibold">{tripPlan.budgetBreakdown.transportation}</span>
          </div>
        </div>
        <div className="mt-4 p-4 bg-orange-50 border-2 border-orange-200 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold text-gray-900">Total Estimated Cost</span>
            <span className="text-2xl font-bold text-orange-600">{tripPlan.budgetBreakdown.total}</span>
          </div>
        </div>
      </div>

      {/* Day-by-Day Itinerary */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center">
          <Calendar className="w-7 h-7 mr-2 text-orange-600" />
          Day-by-Day Itinerary
        </h2>

        {tripPlan.days.map((day, index) => (
          <div key={index} className="bg-white rounded-xl shadow-lg p-6">
            {/* Day Header */}
            <div className="border-b border-gray-200 pb-4 mb-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <span className="text-xl font-bold text-orange-600">{day.day}</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{day.title}</h3>
                      <p className="text-sm text-gray-600">{day.theme}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Activities */}
            <div className="space-y-4 mb-6">
              {day.activities.map((activity, actIndex) => (
                <div key={actIndex} className="flex gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="text-sm text-orange-600 font-semibold">{activity.time}</div>
                        <h4 className="text-lg font-bold text-gray-900">{activity.title}</h4>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600">{activity.duration}</div>
                        <div className="text-lg font-bold text-green-600">{activity.cost}</div>
                      </div>
                    </div>
                    <p className="text-gray-700 mb-2">{activity.description}</p>
                    <div className="flex items-start space-x-2 text-sm text-gray-600">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{activity.location}</span>
                    </div>
                    {activity.tips && (
                      <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-start space-x-2">
                          <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-blue-900">{activity.tips}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Meals */}
            <div className="bg-amber-50 rounded-lg p-4 mb-4">
              <h4 className="font-bold text-gray-900 mb-3 flex items-center">
                <Utensils className="w-5 h-5 mr-2 text-amber-600" />
                Meal Recommendations
              </h4>
              <div className="grid md:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="font-semibold text-gray-700">☕ Breakfast:</span>
                  <p className="text-gray-600">{day.meals.breakfast}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">🍽️ Lunch:</span>
                  <p className="text-gray-600">{day.meals.lunch}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">🌙 Dinner:</span>
                  <p className="text-gray-600">{day.meals.dinner}</p>
                </div>
              </div>
            </div>

            {/* Accommodation */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-bold text-gray-900 mb-3 flex items-center">
                <Hotel className="w-5 h-5 mr-2 text-blue-600" />
                Accommodation
              </h4>
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-semibold text-gray-900">{day.accommodation.name}</div>
                  <div className="text-sm text-gray-600">{day.accommodation.type} • {day.accommodation.location}</div>
                  <div className="text-sm text-gray-600 mt-1">
                    Amenities: {day.accommodation.amenities.join(', ')}
                  </div>
                  <div className="text-xs text-blue-700 mt-2 italic">{day.accommodation.bookingTip}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-blue-600">{day.accommodation.priceRange}</div>
                  <div className="text-xs text-gray-500">per night</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Additional Info */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Packing List */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📦 Packing List</h3>
          <ul className="space-y-2">
            {tripPlan.packingList.map((item, index) => (
              <li key={index} className="flex items-center text-gray-700">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Safety Tips */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">⚠️ Safety Tips</h3>
          <ul className="space-y-2">
            {tripPlan.safetyTips.map((tip, index) => (
              <li key={index} className="flex items-start text-gray-700">
                <AlertCircle className="w-4 h-4 text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                {tip}
              </li>
            ))}
          </ul>
        </div>

        {/* Local Customs */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🙏 Local Customs</h3>
          <ul className="space-y-2">
            {tripPlan.localCustoms.map((custom, index) => (
              <li key={index} className="flex items-start text-gray-700">
                <Info className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                {custom}
              </li>
            ))}
          </ul>
        </div>

        {/* Emergency Contacts */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🚨 Emergency Contacts</h3>
          <div className="space-y-2">
            {tripPlan.emergencyContacts.map((contact, index) => (
              <div key={index} className="flex justify-between p-2 bg-red-50 rounded">
                <span className="font-medium text-gray-900">{contact.name}</span>
                <span className="font-bold text-red-600">{contact.number}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Best Time to Visit */}
      <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2">🌤️ Best Time to Visit</h3>
        <p className="text-gray-700">{tripPlan.bestTimeToVisit}</p>
      </div>

      {/* Actions */}
      <div className="flex gap-4">
        <button
          onClick={() => {
            setStep(1);
            setTripPlan(null);
          }}
          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
        >
          Create New Plan
        </button>
        <button
          onClick={() => navigate('/tourist/dashboard')}
          className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-xl font-semibold transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={() => step === 1 ? navigate(-1) : step === 3 ? setStep(2) : setStep(1)}
            className="flex items-center text-orange-600 hover:text-orange-700 mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </button>

          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Sparkles className="w-12 h-12 text-orange-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              AI Trip Planner
            </h1>
            <p className="text-gray-600 text-lg">
              Let AI create your perfect Nepal adventure
            </p>
          </div>

          {/* Progress Steps */}
          {step < 3 && (
            <div className="flex items-center justify-center mb-8">
              <div className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                  step >= 1 ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
                }`}>
                  1
                </div>
                <div className="w-24 h-1 bg-gray-300 mx-2">
                  <div className={`h-full transition-all bg-orange-600`}
                       style={{ width: step >= 2 ? '100%' : '0%' }} />
                </div>
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                  step >= 2 ? 'bg-orange-600 text-white' : 'bg-gray-300 text-gray-600'
                }`}>
                  2
                </div>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderTripPlan()}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default TripPlanner;