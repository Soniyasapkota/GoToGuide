import { Link } from 'react-router-dom';
import { MapPin, Compass, Shield, Mountain, Users, Star } from 'lucide-react';

const GetStarted = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2Y5NzMxNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-40"></div>

      <header className="relative bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="relative">
              <MapPin className="w-9 h-9 text-orange-600 group-hover:scale-110 transition-transform" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-400 rounded-full animate-pulse"></div>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">GoToGuide</span>
          </Link>
          <Link to="/login" className="text-gray-700 hover:text-orange-600 font-semibold transition-colors">
            Already have an account? <span className="underline underline-offset-2">Sign in</span>
          </Link>
        </div>
      </header>

      <div className="relative max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center bg-white/80 backdrop-blur-sm px-5 py-2.5 rounded-full text-sm font-semibold mb-6 border-2 border-orange-200 shadow-lg">
            <Mountain className="w-4 h-4 mr-2 text-orange-600" />
            Choose Your Adventure
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 mb-6 leading-tight">
            Get Started with<br />
            <span className="bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">GoToGuide</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Select your role to begin your journey
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          <Link to="/register/tourist" className="group">
            <div className="bg-white rounded-3xl shadow-xl p-10 border-2 border-gray-200 hover:border-orange-500 transition-all transform hover:scale-105 hover:shadow-2xl">
              <div className="relative inline-block mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Compass className="w-10 h-10 text-blue-600" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-lg">
                  1K+
                </div>
              </div>

              <h2 className="text-3xl font-extrabold text-gray-900 mb-4">
                I'm a Tourist
              </h2>
              <p className="text-gray-600 mb-8 leading-relaxed text-lg">
                Discover amazing destinations, connect with verified local guides, and create unforgettable travel experiences.
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <Star className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Browse verified guides</p>
                    <p className="text-sm text-gray-600">Find the perfect guide for your adventure</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <MapPin className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Real-time tracking</p>
                    <p className="text-sm text-gray-600">Stay connected during your journey</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <Mountain className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">AI trip planner</p>
                    <p className="text-sm text-gray-600">Get personalized recommendations</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-blue-600 to-cyan-600 group-hover:from-blue-700 group-hover:to-cyan-700 text-white py-4 rounded-2xl font-bold text-lg text-center transition-all shadow-lg group-hover:shadow-xl">
                Register as Tourist
              </div>
            </div>
          </Link>

          <Link to="/register/guide" className="group">
            <div className="bg-white rounded-3xl shadow-xl p-10 border-2 border-gray-200 hover:border-orange-500 transition-all transform hover:scale-105 hover:shadow-2xl">
              <div className="relative inline-block mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-100 to-amber-100 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Shield className="w-10 h-10 text-orange-600" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-lg">
                  ✓
                </div>
              </div>

              <h2 className="text-3xl font-extrabold text-gray-900 mb-4">
                I'm a Guide
              </h2>
              <p className="text-gray-600 mb-8 leading-relaxed text-lg">
                Share your local expertise, earn income, and help travelers discover the best of Nepal.
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <Shield className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Get verified</p>
                    <p className="text-sm text-gray-600">Build trust with verified credentials</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <Users className="w-4 h-4 text-orange-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Connect with travelers</p>
                    <p className="text-sm text-gray-600">Meet adventurers from around the world</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mr-3 mt-0.5">
                    <Star className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Earn income</p>
                    <p className="text-sm text-gray-600">Turn your expertise into earnings</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-orange-600 to-amber-600 group-hover:from-orange-700 group-hover:to-amber-700 text-white py-4 rounded-2xl font-bold text-lg text-center transition-all shadow-lg group-hover:shadow-xl">
                Register as Guide
              </div>
            </div>
          </Link>
        </div>

        <div className="mt-16 text-center">
          <div className="inline-flex items-center bg-white/80 backdrop-blur-sm px-6 py-3 rounded-full shadow-lg border-2 border-gray-200">
            <Shield className="w-5 h-5 text-green-600 mr-2" />
            <span className="text-sm font-semibold text-gray-700">
              Trusted by <span className="text-orange-600">1000+</span> travelers and guides
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GetStarted;
