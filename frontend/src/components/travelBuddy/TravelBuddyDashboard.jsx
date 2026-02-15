import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Plus, Search, MapPin, Calendar, DollarSign,
  Heart, TrendingUp, Filter, Sparkles, UserPlus
} from 'lucide-react';
import axios from '../../config/axiosConfig';
import Layout from '../layout/Layout';
import toast from 'react-hot-toast';

const TravelBuddyDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('discover'); // discover, myGroups, matches
  const [tripGroups, setTripGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    destination: '',
    budgetRange: '',
    travelStyle: '',
    startDate: ''
  });

  useEffect(() => {
    if (activeTab === 'discover') fetchTripGroups();
    else if (activeTab === 'myGroups') fetchMyGroups();
    else if (activeTab === 'matches') fetchMatches();
  }, [activeTab]);

  const fetchTripGroups = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.destination) params.append('destination', filters.destination);
      if (filters.budgetRange) params.append('budgetRange', filters.budgetRange);
      if (filters.travelStyle) params.append('travelStyle', filters.travelStyle);
      if (filters.startDate) params.append('startDate', filters.startDate);

      const response = await axios.get(`/api/travel-buddy/groups?${params}`);
      setTripGroups(response.data.data.tripGroups);
    } catch (error) {
      console.error('Fetch groups error:', error);
      toast.error('Failed to load trip groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyGroups = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/travel-buddy/groups/my');
      setMyGroups(response.data.data.tripGroups);
    } catch (error) {
      console.error('Fetch my groups error:', error);
      toast.error('Failed to load your groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/travel-buddy/match');
      setMatches(response.data.data.matches);
    } catch (error) {
      console.error('Fetch matches error:', error);
      toast.error('Failed to find matches');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async (groupId) => {
    try {
      await axios.post(`/api/travel-buddy/groups/${groupId}/join`);
      toast.success('Join request sent! Waiting for approval');
      fetchTripGroups();
    } catch (error) {
      console.error('Join group error:', error);
      toast.error(error.response?.data?.message || 'Failed to join group');
    }
  };

  const handleSendBuddyRequest = async (userId) => {
    try {
      await axios.post('/api/travel-buddy/buddy-request', {
        receiverId: userId,
        message: 'Hey! I think we would make great travel buddies!'
      });
      toast.success('Buddy request sent!');
    } catch (error) {
      console.error('Send request error:', error);
      toast.error(error.response?.data?.message || 'Failed to send request');
    }
  };

  const TripGroupCard = ({ group }) => {
    const memberCount = group._count?.members || group.members?.filter(m => m.status === 'APPROVED').length || 0;
    const isFull = memberCount >= group.maxMembers;

    return (
      <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900 mb-2">{group.title}</h3>
              <p className="text-gray-600 text-sm line-clamp-2">{group.description}</p>
            </div>
            {isFull && (
              <span className="ml-2 bg-red-100 text-red-600 text-xs font-semibold px-3 py-1 rounded-full">
                Full
              </span>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center text-sm text-gray-600">
              <MapPin className="w-4 h-4 mr-2 text-orange-600" />
              {group.destination}
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="w-4 h-4 mr-2 text-blue-600" />
              {new Date(group.startDate).toLocaleDateString()}
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <DollarSign className="w-4 h-4 mr-2 text-green-600" />
              {group.budgetRange}
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Users className="w-4 h-4 mr-2 text-purple-600" />
              {memberCount}/{group.maxMembers} Members
            </div>
          </div>

          {/* Interests Tags */}
          {group.interests?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {group.interests.slice(0, 3).map((interest, idx) => (
                <span key={idx} className="bg-orange-50 text-orange-600 text-xs px-3 py-1 rounded-full">
                  {interest}
                </span>
              ))}
              {group.interests.length > 3 && (
                <span className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
                  +{group.interests.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Creator & Members Preview */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              {group.creator?.profileImage ? (
                <img
                  src={group.creator.profileImage}
                  alt={group.creator.name}
                  className="w-8 h-8 rounded-full"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white text-sm font-bold">
                  {group.creator?.name?.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-gray-900">{group.creator?.name}</p>
                <p className="text-xs text-gray-500">Group Admin</p>
              </div>
            </div>

            {/* Members Avatars */}
            {group.members && group.members.length > 0 && (
              <div className="flex -space-x-2">
                {group.members.slice(0, 3).map((member, idx) => (
                  member.user?.profileImage ? (
                    <img
                      key={idx}
                      src={member.user.profileImage}
                      alt={member.user.name}
                      className="w-8 h-8 rounded-full border-2 border-white"
                    />
                  ) : (
                    <div key={idx} className="w-8 h-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-white text-xs font-bold">
                      {member.user?.name?.charAt(0)}
                    </div>
                  )
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/travel-buddy/groups/${group.id}`)}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold transition-colors"
            >
              View Details
            </button>
            <button
              onClick={() => handleJoinGroup(group.id)}
              disabled={isFull}
              className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 text-white py-2 rounded-lg font-semibold transition-colors"
            >
              {isFull ? 'Full' : 'Join Group'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const MatchCard = ({ match }) => {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all">
        <div className="flex items-start space-x-4">
          {/* Profile Image */}
          <div className="relative">
            {match.profileImage ? (
              <img
                src={match.profileImage}
                alt={match.name}
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white text-2xl font-bold">
                {match.name.charAt(0)}
              </div>
            )}
            {/* Match Score Badge */}
            <div className="absolute -bottom-2 -right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {match.matchScore}% Match
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-1">{match.name}</h3>
            {match.city && (
              <p className="text-sm text-gray-600 mb-2">
                📍 {match.city}, {match.country}
              </p>
            )}
            {match.bio && (
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{match.bio}</p>
            )}

            {/* Common Interests */}
            {match.interests?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {match.interests.slice(0, 3).map((interest, idx) => (
                  <span key={idx} className="bg-purple-50 text-purple-600 text-xs px-2 py-1 rounded-full">
                    {interest}
                  </span>
                ))}
              </div>
            )}

            {/* Travel Style & Budget */}
            <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
              {match.travelStyle && (
                <span className="flex items-center">
                  <Sparkles className="w-4 h-4 mr-1" />
                  {match.travelStyle}
                </span>
              )}
              {match.budgetRange && (
                <span className="flex items-center">
                  <DollarSign className="w-4 h-4 mr-1" />
                  {match.budgetRange}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => navigate(`/travel-buddy/profile/${match.id}`)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold transition-colors text-sm"
              >
                View Profile
              </button>
              <button
                onClick={() => handleSendBuddyRequest(match.id)}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2 rounded-lg font-semibold transition-colors text-sm flex items-center justify-center"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Connect
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                  Find Your Travel Buddies 🌍
                </h1>
                <p className="text-gray-600 text-lg">
                  Connect with like-minded travelers and explore together
                </p>
              </div>
              <button
                onClick={() => navigate('/travel-buddy/create-group')}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center space-x-2 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Create Trip Group</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex space-x-2 bg-white p-2 rounded-xl shadow-sm">
              <button
                onClick={() => setActiveTab('discover')}
                className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                  activeTab === 'discover'
                    ? 'bg-orange-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                🔍 Discover Groups
              </button>
              <button
                onClick={() => setActiveTab('myGroups')}
                className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                  activeTab === 'myGroups'
                    ? 'bg-orange-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                👥 My Groups
              </button>
              <button
                onClick={() => setActiveTab('matches')}
                className={`flex-1 py-3 rounded-lg font-semibold transition-colors ${
                  activeTab === 'matches'
                    ? 'bg-orange-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                ✨ Smart Matches
              </button>
            </div>
          </div>

          {/* Filters (only for discover tab) */}
          {activeTab === 'discover' && (
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <div className="grid md:grid-cols-4 gap-4">
                <input
                  type="text"
                  placeholder="Destination..."
                  value={filters.destination}
                  onChange={(e) => setFilters({ ...filters, destination: e.target.value })}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
                <select
                  value={filters.budgetRange}
                  onChange={(e) => setFilters({ ...filters, budgetRange: e.target.value })}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Budget Range</option>
                  <option value="$500-1000">$500-1000</option>
                  <option value="$1000-2500">$1000-2500</option>
                  <option value="$2500-5000">$2500-5000</option>
                  <option value="$5000+">$5000+</option>
                </select>
                <select
                  value={filters.travelStyle}
                  onChange={(e) => setFilters({ ...filters, travelStyle: e.target.value })}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Travel Style</option>
                  <option value="BACKPACKER">Backpacker</option>
                  <option value="MID_RANGE">Mid-Range</option>
                  <option value="LUXURY">Luxury</option>
                  <option value="ADVENTURE">Adventure</option>
                </select>
                <button
                  onClick={fetchTripGroups}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div>
              {activeTab === 'discover' && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {tripGroups.length === 0 ? (
                    <div className="col-span-full bg-white rounded-xl shadow-lg p-12 text-center">
                      <Users className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">No Trip Groups Found</h3>
                      <p className="text-gray-600 mb-6">Be the first to create one!</p>
                      <button
                        onClick={() => navigate('/travel-buddy/create-group')}
                        className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                      >
                        Create Trip Group
                      </button>
                    </div>
                  ) : (
                    tripGroups.map(group => <TripGroupCard key={group.id} group={group} />)
                  )}
                </div>
              )}

              {activeTab === 'myGroups' && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myGroups.length === 0 ? (
                    <div className="col-span-full bg-white rounded-xl shadow-lg p-12 text-center">
                      <Users className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">No Groups Yet</h3>
                      <p className="text-gray-600 mb-6">Join or create a trip group to get started</p>
                    </div>
                  ) : (
                    myGroups.map(group => <TripGroupCard key={group.id} group={group} />)
                  )}
                </div>
              )}

              {activeTab === 'matches' && (
                <div className="grid md:grid-cols-2 gap-6">
                  {matches.length === 0 ? (
                    <div className="col-span-full bg-white rounded-xl shadow-lg p-12 text-center">
                      <Heart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">No Matches Yet</h3>
                      <p className="text-gray-600 mb-6">
                        Complete your travel profile to get better matches
                      </p>
                      <button
                        onClick={() => navigate('/travel-buddy/profile/edit')}
                        className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-xl font-semibold"
                      >
                        Complete Profile
                      </button>
                    </div>
                  ) : (
                    matches.map(match => <MatchCard key={match.id} match={match} />)
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default TravelBuddyDashboard;