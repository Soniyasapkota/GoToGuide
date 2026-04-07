import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MapPin, LogOut, Camera, User, Mail, Phone, Calendar, Shield, Edit2, Lock,
  X, Check, Globe, Heart, DollarSign, Sparkles, Award, Map as MapIcon, Trash2, AlertTriangle
} from 'lucide-react';
import axios from '../config/axiosConfig';
import Layout from '../components/layout/Layout';
import toast from 'react-hot-toast';

const TouristProfile = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('basic'); // basic, travel, security
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [changePasswordMode, setChangePasswordMode] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  // Basic Profile Data
  const [profileData, setProfileData] = useState({
    name: '',
    phone: ''
  });
  
  // Travel Profile Data
  const [travelData, setTravelData] = useState({
    bio: '',
    interests: [],
    travelStyle: '',
    budgetRange: '',
    languagesSpoken: [],
    gender: '',
    dateOfBirth: '',
    city: '',
    country: '',
    isProfilePublic: true
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const interestOptions = [
    'Culture & Heritage', 'Trekking & Hiking', 'Food & Cuisine', 'Nightlife',
    'Temples & Spirituality', 'Adventure Sports', 'Nature & Wildlife', 'Photography',
    'Shopping', 'Beach & Relaxation', 'Music & Festivals', 'Local Markets'
  ];

  const languageOptions = [
    'English', 'Nepali', 'Hindi', 'Chinese', 'Japanese', 'Korean',
    'Spanish', 'French', 'German', 'Italian', 'Arabic', 'Portuguese'
  ];

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || ''
      });
      
      setTravelData({
        bio: user.bio || '',
        interests: user.interests || [],
        travelStyle: user.travelStyle || '',
        budgetRange: user.budgetRange || '',
        languagesSpoken: user.languagesSpoken || [],
        gender: user.gender || '',
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        city: user.city || '',
        country: user.country || '',
        isProfilePublic: user.isProfilePublic !== false
      });
    }
  }, [user]);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('profileImage', selectedFile);

    setLoading(true);
    try {
      const response = await axios.post('/api/profile/picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      updateUser(response.data.data.user);
      toast.success('Profile picture updated successfully!');
      setSelectedFile(null);
      setImagePreview(null);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload image');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteImage = async () => {
    if (!confirm('Are you sure you want to delete your profile picture?')) return;

    setLoading(true);
    try {
      const response = await axios.delete('/api/profile/picture');
      updateUser(response.data.data.user);
      toast.success('Profile picture deleted successfully!');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error.response?.data?.message || 'Failed to delete image');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBasicProfile = async (e) => {
    e.preventDefault();
    if (!profileData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.put('/api/profile', profileData);
      updateUser(response.data.data.user);
      toast.success('Profile updated successfully!');
      setEditMode(false);
    } catch (error) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTravelProfile = async (e) => {
    e.preventDefault();
    
    if (travelData.interests.length === 0) {
      toast.error('Please select at least one interest');
      return;
    }
      console.log('🚀 Sending travel data:', travelData);


    setLoading(true);
    try {
      const response = await axios.put('/api/travel-buddy/profile', travelData);

          console.log('✅ Response from server:', response.data);

      updateUser(response.data.data.user);
      toast.success('Travel profile updated successfully!');
      setEditMode(false);
    } catch (error) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || 'Failed to update travel profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await axios.put('/api/profile/password', passwordData);
      toast.success('Password changed successfully!');
      setChangePasswordMode(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Password change error:', error);
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error('Please enter your password to confirm deletion.');
      return;
    }
    setDeleteLoading(true);
    try {
      await axios.delete('/api/auth/delete-account', { data: { password: deletePassword } });
      toast.success('Account deleted successfully.');
      logout();
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete account.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleInterestToggle = (interest) => {
    setTravelData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleLanguageToggle = (language) => {
    setTravelData(prev => ({
      ...prev,
      languagesSpoken: prev.languagesSpoken.includes(language)
        ? prev.languagesSpoken.filter(l => l !== language)
        : [...prev.languagesSpoken, language]
    }));
  };

  const calculateAge = () => {
    if (!user?.dateOfBirth) return null;
    const today = new Date();
    const birth = new Date(user.dateOfBirth);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const profileComplete = user?.bio && user?.interests?.length > 0 && user?.travelStyle;

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-8 py-12 text-white">
              <div className="flex items-center space-x-6">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                    {imagePreview || user?.profileImage ? (
                      <img
                        src={imagePreview || user?.profileImage}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-16 h-16" />
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-white text-orange-600 p-2 rounded-full cursor-pointer hover:bg-orange-50 transition-colors">
                    <Camera className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl font-bold mb-2">{user?.name}</h1>
                  <p className="text-orange-100 mb-4">{user?.email}</p>
                  <div className="flex items-center space-x-2">
                    <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                      <Shield className="w-4 h-4 mr-1" />
                      <span className="text-sm font-semibold">{user?.role}</span>
                    </div>
                    {user?.isEmailVerified && (
                      <div className="bg-green-500/80 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                        <Check className="w-4 h-4 mr-1" />
                        <span className="text-sm font-semibold">Verified</span>
                      </div>
                    )}
                    {user?.city && (
                      <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span className="text-sm font-semibold">{user.city}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {selectedFile && (
                <div className="mt-4 flex items-center space-x-3">
                  <button
                    onClick={handleImageUpload}
                    disabled={loading}
                    className="bg-white text-orange-600 px-6 py-2 rounded-lg font-semibold hover:bg-orange-50 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Uploading...' : 'Upload Photo'}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setImagePreview(null);
                    }}
                    className="bg-white/20 text-white px-6 py-2 rounded-lg font-semibold hover:bg-white/30 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {user?.profileImage && !selectedFile && (
                <div className="mt-4">
                  <button
                    onClick={handleDeleteImage}
                    disabled={loading}
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Deleting...' : 'Delete Photo'}
                  </button>
                </div>
              )}
            </div>

            {/* Profile Completion Alert */}
            {!profileComplete && (
              <div className="mx-8 -mt-4 mb-4 bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                <div className="flex items-start space-x-3">
                  <Sparkles className="w-6 h-6 text-yellow-600 mt-1" />
                  <div>
                    <h3 className="font-bold text-yellow-900 mb-1">Complete Your Travel Profile</h3>
                    <p className="text-sm text-yellow-800 mb-3">
                      Get better travel buddy matches! Add your travel preferences, interests, and bio.
                    </p>
                    <button
                      onClick={() => setActiveTab('travel')}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    >
                      Complete Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tabs Navigation */}
            <div className="border-b border-gray-200 px-8">
              <div className="flex space-x-1">
                <button
                  onClick={() => {
                    setActiveTab('basic');
                    setEditMode(false);
                    setChangePasswordMode(false);
                  }}
                  className={`px-6 py-4 font-semibold transition-colors relative ${
                    activeTab === 'basic'
                      ? 'text-orange-600 border-b-2 border-orange-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <User className="w-5 h-5 inline mr-2" />
                  Basic Info
                </button>
                <button
                  onClick={() => {
                    setActiveTab('travel');
                    setEditMode(false);
                    setChangePasswordMode(false);
                  }}
                  className={`px-6 py-4 font-semibold transition-colors relative ${
                    activeTab === 'travel'
                      ? 'text-orange-600 border-b-2 border-orange-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Globe className="w-5 h-5 inline mr-2" />
                  Travel Profile
                  {!profileComplete && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setActiveTab('security');
                    setEditMode(false);
                    setChangePasswordMode(false);
                  }}
                  className={`px-6 py-4 font-semibold transition-colors ${
                    activeTab === 'security'
                      ? 'text-orange-600 border-b-2 border-orange-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Lock className="w-5 h-5 inline mr-2" />
                  Security
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-8">
              {/* BASIC INFO TAB */}
              {activeTab === 'basic' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Basic Information</h2>
                    {!editMode && (
                      <button
                        onClick={() => setEditMode(true)}
                        className="flex items-center space-x-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  {editMode ? (
                    <form onSubmit={handleUpdateBasicProfile} className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          value={profileData.name}
                          onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditMode(false);
                            setProfileData({
                              name: user?.name || '',
                              phone: user?.phone || ''
                            });
                          }}
                          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <User className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-sm text-gray-600">Full Name</p>
                          <p className="font-semibold text-gray-900">{user?.name}</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-sm text-gray-600">Email</p>
                          <p className="font-semibold text-gray-900">{user?.email}</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-sm text-gray-600">Phone</p>
                          <p className="font-semibold text-gray-900">{user?.phone || 'Not provided'}</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-sm text-gray-600">Member Since</p>
                          <p className="font-semibold text-gray-900">
                            {new Date(user?.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TRAVEL PROFILE TAB */}
              {activeTab === 'travel' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Travel Profile</h2>
                      <p className="text-gray-600">Help us find your perfect travel buddies</p>
                    </div>
                    {!editMode && (
                      <button
                        onClick={() => setEditMode(true)}
                        className="flex items-center space-x-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  {editMode ? (
                    <form onSubmit={handleUpdateTravelProfile} className="space-y-8">
                      {/* Bio */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          About You
                        </label>
                        <textarea
                          value={travelData.bio}
                          onChange={(e) => setTravelData({ ...travelData, bio: e.target.value })}
                          placeholder="Tell potential travel buddies about yourself..."
                          rows={4}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      {/* Location */}
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            City
                          </label>
                          <input
                            type="text"
                            value={travelData.city}
                            onChange={(e) => setTravelData({ ...travelData, city: e.target.value })}
                            placeholder="e.g., Kathmandu"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Country
                          </label>
                          <input
                            type="text"
                            value={travelData.country}
                            onChange={(e) => setTravelData({ ...travelData, country: e.target.value })}
                            placeholder="e.g., Nepal"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                      </div>

                      {/* Travel Preferences */}
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Travel Style *
                          </label>
                          <select
                            value={travelData.travelStyle}
                            onChange={(e) => setTravelData({ ...travelData, travelStyle: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                            required
                          >
                            <option value="">Select style...</option>
                            <option value="BACKPACKER">🎒 Backpacker</option>
                            <option value="MID_RANGE">🏨 Mid-Range</option>
                            <option value="LUXURY">✨ Luxury</option>
                            <option value="ADVENTURE">🪂 Adventure</option>
                            <option value="CULTURAL">🏛️ Cultural</option>
                            <option value="RELAXATION">🏖️ Relaxation</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Budget Range *
                          </label>
                          <select
                            value={travelData.budgetRange}
                            onChange={(e) => setTravelData({ ...travelData, budgetRange: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                            required
                          >
                            <option value="">Select budget...</option>
                            <option value="$500-1000">$500-1000 (Budget)</option>
                            <option value="$1000-2500">$1000-2500 (Mid-range)</option>
                            <option value="$2500-5000">$2500-5000 (Comfortable)</option>
                            <option value="$5000+">$5000+ (Luxury)</option>
                          </select>
                        </div>
                      </div>

                      {/* Personal Info */}
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Gender (Optional)
                          </label>
                          <select
                            value={travelData.gender}
                            onChange={(e) => setTravelData({ ...travelData, gender: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          >
                            <option value="">Prefer not to say</option>
                            <option value="MALE">Male</option>
                            <option value="FEMALE">Female</option>
                            <option value="OTHER">Other</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Date of Birth (Optional)
                          </label>
                          <input
                            type="date"
                            value={travelData.dateOfBirth}
                            onChange={(e) => setTravelData({ ...travelData, dateOfBirth: e.target.value })}
                            max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                      </div>

                      {/* Interests */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-4">
                          Travel Interests * (Select at least one)
                        </label>
                        <div className="grid md:grid-cols-3 gap-3">
                          {interestOptions.map(interest => (
                            <button
                              key={interest}
                              type="button"
                              onClick={() => handleInterestToggle(interest)}
                              className={`p-3 border-2 rounded-lg text-sm text-left transition-all ${
                                travelData.interests.includes(interest)
                                  ? 'border-orange-500 bg-orange-50 text-orange-700 font-semibold'
                                  : 'border-gray-200 hover:border-orange-300 text-gray-700'
                              }`}
                            >
                              {interest}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Languages */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-4">
                          Languages You Speak
                        </label>
                        <div className="grid md:grid-cols-4 gap-3">
                          {languageOptions.map(language => (
                            <button
                              key={language}
                              type="button"
                              onClick={() => handleLanguageToggle(language)}
                              className={`p-3 border-2 rounded-lg text-sm transition-all ${
                                travelData.languagesSpoken.includes(language)
                                  ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                                  : 'border-gray-200 hover:border-blue-300 text-gray-700'
                              }`}
                            >
                              {language}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Privacy */}
                      <div className="bg-gray-50 rounded-lg p-6">
                        <div className="flex items-start space-x-3">
                          <input
                            type="checkbox"
                            id="isProfilePublic"
                            checked={travelData.isProfilePublic}
                            onChange={(e) => setTravelData({ ...travelData, isProfilePublic: e.target.checked })}
                            className="w-5 h-5 text-orange-600 rounded mt-1"
                          />
                          <div className="flex-1">
                            <label htmlFor="isProfilePublic" className="font-semibold text-gray-900 cursor-pointer">
                              Make my profile public
                            </label>
                            <p className="text-sm text-gray-600 mt-1">
                              Allow other travelers to discover your profile
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Submit */}
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setEditMode(false)}
                          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-xl font-semibold transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white py-4 rounded-xl font-semibold transition-colors"
                        >
                          {loading ? 'Saving...' : 'Save Travel Profile'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-6">
                      {/* Bio */}
                      {user?.bio && (
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 mb-2">About Me</h3>
                          <p className="text-gray-700">{user.bio}</p>
                        </div>
                      )}

                      {/* Travel Stats */}
                      <div className="grid md:grid-cols-3 gap-4">
                        {user?.travelStyle && (
                          <div className="bg-purple-50 rounded-xl p-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                <Heart className="w-6 h-6 text-purple-600" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Travel Style</p>
                                <p className="font-bold text-gray-900">{user.travelStyle}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {user?.budgetRange && (
                          <div className="bg-green-50 rounded-xl p-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                <DollarSign className="w-6 h-6 text-green-600" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Budget Range</p>
                                <p className="font-bold text-gray-900">{user.budgetRange}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {calculateAge() && (
                          <div className="bg-blue-50 rounded-xl p-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                <Calendar className="w-6 h-6 text-blue-600" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Age</p>
                                <p className="font-bold text-gray-900">{calculateAge()} years</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Interests */}
                      {user?.interests?.length > 0 && (
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 mb-3">Travel Interests</h3>
                          <div className="flex flex-wrap gap-2">
                            {user.interests.map((interest, idx) => (
                              <span
                                key={idx}
                                className="bg-orange-100 text-orange-700 px-4 py-2 rounded-full text-sm font-medium"
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Languages */}
                      {user?.languagesSpoken?.length > 0 && (
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 mb-3">Languages</h3>
                          <div className="flex flex-wrap gap-2">
                            {user.languagesSpoken.map((language, idx) => (
                              <span
                                key={idx}
                                className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium"
                              >
                                {language}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Empty State */}
                      {!user?.bio && !user?.interests?.length && (
                        <div className="text-center py-12">
                          <Sparkles className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-xl font-bold text-gray-900 mb-2">Complete Your Travel Profile</h3>
                          <p className="text-gray-600 mb-6">
                            Add details to find your perfect travel buddies!
                          </p>
                          <button
                            onClick={() => setEditMode(true)}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                          >
                            Get Started
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* SECURITY TAB */}
              {activeTab === 'security' && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Security Settings</h2>
                    <p className="text-gray-600">Manage your password and account security</p>
                  </div>

                  {changePasswordMode ? (
                    <form onSubmit={handleChangePassword} className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Current Password *
                        </label>
                        <input
                          type="password"
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          New Password *
                        </label>
                        <input
                          type="password"
                          value={passwordData.newPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          required
                          minLength={6}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Confirm New Password *
                        </label>
                        <input
                          type="password"
                          value={passwordData.confirmPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                          required
                        />
                      </div>

                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Changing...' : 'Change Password'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setChangePasswordMode(false);
                            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                          }}
                          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <div className="bg-gray-50 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-bold text-gray-900 mb-1">Password</h3>
                            <p className="text-sm text-gray-600">Last changed on {new Date(user?.updatedAt).toLocaleDateString()}</p>
                          </div>
                          <button
                            onClick={() => setChangePasswordMode(true)}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                          >
                            Change Password
                          </button>
                        </div>
                      </div>

                      <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
                        <h3 className="font-bold text-red-900 mb-2">Danger Zone</h3>
                        <p className="text-sm text-red-800 mb-4">
                          Once you delete your account, there is no going back. Please be certain.
                        </p>
                        <button
                          onClick={() => setShowDeleteModal(true)}
                          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete Account
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Delete Account</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>

            <p className="text-gray-700 text-sm mb-4">
              All your data will be permanently removed. You won't be able to recover your profile, bookings history, or reviews.
              <strong className="block mt-1 text-red-700">Note: You cannot delete your account while you have an ongoing tour.</strong>
            </p>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Enter your password to confirm
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Your current password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { setShowDeleteModal(false); setDeletePassword(''); }}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {deleteLoading ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Deleting...</>
                ) : (
                  <><Trash2 className="w-4 h-4" /> Delete My Account</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default TouristProfile;