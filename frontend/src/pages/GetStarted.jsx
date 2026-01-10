import { Link } from 'react-router-dom';
import { User, Compass, MapPin, Star, MessageCircle, Shield } from 'lucide-react';

const GetStarted = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </Link>
          <Link to="/login" className="text-orange-600 hover:text-orange-700 font-medium">
            Sign In
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-orange-100 rounded-full mb-6">
            <MapPin className="w-10 h-10 text-orange-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Join GoToGuide
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose how you want to experience Nepal
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Tourist Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-8 text-white">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
                <User className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-bold mb-2">I'm a Tourist</h2>
              <p className="text-blue-100">
                Explore Nepal with verified local guides. Book tours, track locations, and create unforgettable memories.
              </p>
            </div>
            
            <div className="p-8">
              <ul className="space-y-4 mb-8">
                <li className="flex items-start">
                  <Star className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Browse and book curated tours</span>
                </li>
                <li className="flex items-start">
                  <MessageCircle className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Real-time chat with guides</span>
                </li>
                <li className="flex items-start">
                  <MapPin className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Track locations and weather</span>
                </li>
                <li className="flex items-start">
                  <Shield className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Write reviews and ratings</span>
                </li>
              </ul>
              
              <Link
                to="/register/tourist"
                className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-4 rounded-xl font-semibold transition-colors"
              >
                Register as Tourist
              </Link>
            </div>
          </div>

          {/* Guide Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow">
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-8 text-white">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
                <Compass className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-bold mb-2">I'm a Guide</h2>
              <p className="text-orange-100">
                Share your expertise and earn income by guiding travelers through Nepal's wonders.
              </p>
            </div>
            
            <div className="p-8">
              <ul className="space-y-4 mb-8">
                <li className="flex items-start">
                  <Star className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Create and manage tours</span>
                </li>
                <li className="flex items-start">
                  <Shield className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Get verified by admin</span>
                </li>
                <li className="flex items-start">
                  <MessageCircle className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Manage bookings and payments</span>
                </li>
                <li className="flex items-start">
                  <User className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Build your reputation</span>
                </li>
              </ul>
              
              <Link
                to="/register/guide"
                className="block w-full bg-orange-600 hover:bg-orange-700 text-white text-center py-4 rounded-xl font-semibold transition-colors"
              >
                Register as Guide
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center mt-12 text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-orange-600 hover:text-orange-700 font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default GetStarted;