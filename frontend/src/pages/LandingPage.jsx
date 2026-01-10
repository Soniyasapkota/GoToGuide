import { Link } from 'react-router-dom';
import { MapPin, Shield, MessageCircle, Users, Star, TrendingUp, Mountain, Compass } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-gray-600 hover:text-orange-600">Features</a>
            <a href="#how-it-works" className="text-gray-600 hover:text-orange-600">How It Works</a>
            <a href="#about" className="text-gray-600 hover:text-orange-600">About</a>
            <Link to="/login" className="text-gray-600 hover:text-orange-600">Login</Link>
            <Link to="/get-started" className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-full font-semibold transition-colors">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="inline-block bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium mb-6">
              Discover Nepal's Hidden Treasures
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
              Your Adventure Starts<br />
              <span className="text-yellow-200">With Trusted Guides</span>
            </h1>
            <p className="text-xl md:text-2xl text-orange-100 max-w-3xl mx-auto mb-10">
              Connect with verified local guides, explore authentic experiences, and create unforgettable memories in the heart of the Himalayas
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register/tourist" className="bg-white hover:bg-gray-100 text-orange-600 px-8 py-4 rounded-full font-semibold text-lg transition-colors inline-flex items-center justify-center">
                <Compass className="w-5 h-5 mr-2" />
                Explore Tours
              </Link>
              <Link to="/register/guide" className="bg-orange-700 hover:bg-orange-800 text-white px-8 py-4 rounded-full font-semibold text-lg transition-colors inline-flex items-center justify-center">
                Become a Guide
              </Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Shield className="w-8 h-8" />
              </div>
              <div className="text-3xl font-bold mb-1">100%</div>
              <div className="text-orange-100">Verified Guides</div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Users className="w-8 h-8" />
              </div>
              <div className="text-3xl font-bold mb-1">1000+</div>
              <div className="text-orange-100">Happy Travelers</div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3">
                <MapPin className="w-8 h-8" />
              </div>
              <div className="text-3xl font-bold mb-1">150+</div>
              <div className="text-orange-100">Destinations</div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Mountain className="w-8 h-8" />
              </div>
              <div className="text-3xl font-bold mb-1">AI</div>
              <div className="text-orange-100">Trip Planner</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gradient-to-br from-orange-50 to-amber-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Choose <span className="text-orange-600">GoToGuide</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Experience the future of travel with our comprehensive platform built for safety, convenience, and authentic experiences
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center mb-6">
                <Shield className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Verified Guides</h3>
              <p className="text-gray-600">
                All guides are thoroughly verified by our admin team to ensure quality and safety
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                <MessageCircle className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Real-Time Chat</h3>
              <p className="text-gray-600">
                Communicate instantly with your guide before, during, and after your trip
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center mb-6">
                <MapPin className="w-7 h-7 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Live Location Tracking</h3>
              <p className="text-gray-600">
                Share and track locations in real-time for enhanced safety and coordination
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-yellow-100 rounded-xl flex items-center justify-center mb-6">
                <Star className="w-7 h-7 text-yellow-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Reviews & Ratings</h3>
              <p className="text-gray-600">
                Read authentic reviews from travelers to make informed decisions
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
                <TrendingUp className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Easy Payments</h3>
              <p className="text-gray-600">
                Secure booking and payment processing with transparent pricing
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="w-14 h-14 bg-orange-100 rounded-xl flex items-center justify-center mb-6">
                <Mountain className="w-7 h-7 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">AI Trip Planner</h3>
              <p className="text-gray-600">
                Get personalized itinerary recommendations powered by AI
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">Simple steps to start your adventure</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-orange-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-6">
                1
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Choose Your Role</h3>
              <p className="text-gray-600">
                Sign up as a tourist to explore or as a guide to share your expertise
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-orange-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-6">
                2
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Get Verified</h3>
              <p className="text-gray-600">
                Verify your email and, for guides, submit documents for admin approval
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-orange-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-6">
                3
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Start Exploring</h3>
              <p className="text-gray-600">
                Book tours, connect with guides, and create unforgettable memories
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-orange-600 to-amber-600 text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Start Your Adventure?</h2>
          <p className="text-xl text-orange-100 mb-8">
            Join thousands of travelers and guides experiencing the best of Nepal
          </p>
          <Link to="/get-started" className="inline-block bg-white hover:bg-gray-100 text-orange-600 px-10 py-4 rounded-full font-bold text-lg transition-colors">
            Get Started Today
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <MapPin className="w-6 h-6 text-orange-500" />
                <span className="text-xl font-bold">GoToGuide</span>
              </div>
              <p className="text-gray-400">
                Connecting travelers with verified local guides for unforgettable experiences in Nepal.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">For Tourists</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-orange-500">Browse Tours</a></li>
                <li><a href="#" className="hover:text-orange-500">Find Guides</a></li>
                <li><a href="#" className="hover:text-orange-500">AI Trip Planner</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">For Guides</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-orange-500">Become a Guide</a></li>
                <li><a href="#" className="hover:text-orange-500">Guide Resources</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 mb-4 md:mb-0">
              © 2025 GoToGuide. All rights reserved.
            </p>
            <div className="flex space-x-6 text-gray-400">
              <a href="#" className="hover:text-orange-500">Kathmandu, Nepal</a>
              <a href="#" className="hover:text-orange-500">+977 1234567890</a>
              <a href="#" className="hover:text-orange-500">info@gotoguide.com</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;