import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Shield, MessageCircle, Users, Star, TrendingUp, Mountain, Compass, Clock, DollarSign, ChevronRight, ArrowRight } from 'lucide-react';
import axios from '../config/axiosConfig';
import MountainsBg from '../assets/Mountains.png'; // adjust import path as needed

const TourCard = ({ tour }) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/tours/${tour.id}`)}
      className="block group cursor-pointer"
    >
      <div className="bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 transform hover:-translate-y-2">
        {/* Image Container */}
        <div className="relative h-56 overflow-hidden bg-gradient-to-br from-orange-100 to-amber-100">
          {tour.images && tour.images.length > 0 ? (
            <img
              src={tour.images[0]}
              alt={tour.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <MapPin className="w-20 h-20 text-orange-300" />
            </div>
          )}
          
          {/* Verified Badge */}
          <div className="absolute top-3 left-3 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center shadow-lg">
            <Shield className="w-3 h-3 mr-1" />
            Verified
          </div>

          {/* Difficulty Badge */}
          <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold border-2 backdrop-blur-sm ${
            tour.difficulty === 'Easy' ? 'bg-green-100 text-green-700 border-green-200' :
            tour.difficulty === 'Moderate' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
            'bg-red-100 text-red-700 border-red-200'
          }`}>
            {tour.difficulty}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Guide Info */}
          <div className="flex items-center mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-2">
              <Users className="w-4 h-4 text-orange-600" />
            </div>
            <span className="text-sm text-gray-600 font-medium">{tour.guide?.name || 'Guide'}</span>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
            {tour.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-gray-600 mb-3">
            <MapPin className="w-4 h-4 mr-1 text-orange-600" />
            <span className="text-sm">{tour.destination}</span>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-600 line-clamp-2 mb-4">
            {tour.description}
          </p>

          {/* Tour Details */}
          <div className="grid grid-cols-2 gap-3 mb-4 pb-4 border-b border-gray-100">
            <div className="flex items-center text-sm text-gray-600">
              <Clock className="w-4 h-4 mr-2 text-orange-600" />
              <span>{tour.duration} days</span>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Users className="w-4 h-4 mr-2 text-orange-600" />
              <span>Max {tour.maxGroupSize}</span>
            </div>
          </div>

          {/* Rating & Price */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {tour.averageRating > 0 ? (
                <>
                  <Star className="w-5 h-5 text-yellow-400 fill-current mr-1" />
                  <span className="font-semibold text-gray-900">
                    {tour.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-gray-500 ml-1">
                    ({tour.reviewCount || 0})
                  </span>
                </>
              ) : (
                <span className="text-sm text-gray-500">New</span>
              )}
            </div>

            <div className="text-right">
              <div className="flex items-center justify-end">
                <DollarSign className="w-5 h-5 text-orange-600" />
                <span className="text-2xl font-bold text-orange-600">
                  {parseFloat(tour.price).toFixed(0)}
                </span>
              </div>
              <span className="text-xs text-gray-500">per person</span>
            </div>
          </div>

          {/* View Button */}
          <button className="w-full mt-4 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white py-3 rounded-xl font-semibold transition-all transform group-hover:scale-105 shadow-md hover:shadow-lg flex items-center justify-center">
            View Details
            <ArrowRight className="w-4 h-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};

const LandingPage = () => {
  const navigate = useNavigate();
  const [featuredTours, setFeaturedTours] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedTours();
  }, []);

  const fetchFeaturedTours = async () => {
    try {
      const response = await axios.get('/api/tours?verified=true');
      // Get top 6 tours based on rating
      const tours = response.data.data.tours
        .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
        .slice(0, 6);
      setFeaturedTours(tours);
    } catch (error) {
      console.error('Failed to fetch tours:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <MapPin className="w-9 h-9 text-orange-600" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-400 rounded-full animate-pulse"></div>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">GoToGuide</span>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">Features</a>
            <a href="#tours" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">Tours</a>
            <a href="#how-it-works" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">How It Works</a>
            <Link to="/login" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">Login</Link>
            <Link to="/get-started" className="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white px-7 py-2.5 rounded-full font-semibold transition-all transform hover:scale-105 shadow-md hover:shadow-lg">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO SECTION — Mountain background image with orange overlay */}
      <section
        className="relative text-white overflow-hidden"
        style={{
          backgroundImage: `url(${MountainsBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
        }}
      >
        {/* Orange gradient overlay — matches screenshot tint */}
        <div className="absolute inset-0 bg-gradient-to-b from-orange-900/70 via-orange-700/60 to-orange-100/80"></div>

        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
          <div className="text-center">
            <div className="inline-flex items-center bg-white/20 backdrop-blur-md px-5 py-2.5 rounded-full text-sm font-semibold mb-8 border border-white/30 shadow-lg">
              <Mountain className="w-4 h-4 mr-2" />
              Discover Nepal's Hidden Treasures
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold mb-8 leading-tight tracking-tight">
              Your Adventure Starts<br />
              <span className="bg-gradient-to-r from-yellow-200 to-amber-200 bg-clip-text text-transparent">With Trusted Guides</span>
            </h1>
            <p className="text-xl md:text-2xl text-orange-50 max-w-3xl mx-auto mb-12 leading-relaxed font-light">
              Connect with verified local guides, explore authentic experiences, and create unforgettable memories in the heart of the Himalayas
            </p>
            <div className="flex flex-col sm:flex-row gap-5 justify-center">
              <Link to="/register/tourist" className="group bg-white hover:bg-gray-50 text-orange-600 px-9 py-4 rounded-full font-bold text-lg transition-all inline-flex items-center justify-center shadow-xl hover:shadow-2xl transform hover:scale-105">
                <Compass className="w-5 h-5 mr-2 group-hover:rotate-12 transition-transform" />
                Explore Tours
              </Link>
              <Link to="/register/guide" className="group bg-orange-800/80 hover:bg-orange-800 backdrop-blur-sm text-white px-9 py-4 rounded-full font-bold text-lg transition-all inline-flex items-center justify-center shadow-xl hover:shadow-2xl transform hover:scale-105 border-2 border-white/20">
                Become a Guide
              </Link>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { icon: Shield, label: '100%', desc: 'Verified Guides' },
              { icon: Users, label: '1000+', desc: 'Happy Travelers' },
              { icon: MapPin, label: '150+', desc: 'Destinations' },
              { icon: Mountain, label: 'AI', desc: 'Trip Planner' }
            ].map((stat, index) => (
              <div key={index} className="text-center transform hover:scale-110 transition-transform">
                <div className="w-16 h-16 md:w-20 md:h-20 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg border border-white/30">
                  <stat.icon className="w-8 h-8 md:w-10 md:h-10" />
                </div>
                <div className="text-3xl md:text-4xl font-extrabold mb-2">{stat.label}</div>
                <div className="text-orange-50 font-medium">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Tours Section */}
      <section id="tours" className="py-24 bg-gradient-to-br from-orange-50 via-white to-amber-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-block bg-orange-100 text-orange-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Popular Destinations
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">
              Featured <span className="bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">Tours</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Explore our handpicked selection of the most popular tours with verified guides
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : featuredTours.length === 0 ? (
            <div className="text-center bg-white p-16 rounded-2xl shadow-lg">
              <Mountain className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-2xl font-bold mb-2">No Tours Available Yet</h3>
              <p className="text-gray-600 mb-6">
                New adventures are being added soon!
              </p>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                {featuredTours.map((tour) => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>
              
              <div className="text-center">
                <button 
                  onClick={() => navigate('/tours')}
                  className="inline-flex items-center bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  View All Tours
                  <ChevronRight className="w-5 h-5 ml-2" />
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-block bg-orange-100 text-orange-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Why Choose Us
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">
              Why Choose <span className="bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">GoToGuide</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Experience the future of travel with our comprehensive platform built for safety, convenience, and authentic experiences
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Shield, color: 'green', title: 'Verified Guides', desc: 'All guides are thoroughly verified by our admin team to ensure quality and safety' },
              { icon: MessageCircle, color: 'blue', title: 'Real-Time Chat', desc: 'Communicate instantly with your guide before, during, and after your trip' },
              { icon: MapPin, color: 'red', title: 'Live Location Tracking', desc: 'Share and track locations in real-time for enhanced safety and coordination' },
              { icon: Star, color: 'yellow', title: 'Reviews & Ratings', desc: 'Read authentic reviews from travelers to make informed decisions' },
              { icon: TrendingUp, color: 'purple', title: 'Easy Payments', desc: 'Secure booking and payment processing with transparent pricing' },
              { icon: Mountain, color: 'orange', title: 'AI Trip Planner', desc: 'Get personalized itinerary recommendations powered by AI' }
            ].map((feature, index) => (
              <div key={index} className="group bg-white rounded-3xl shadow-lg p-8 hover:shadow-2xl transition-all transform hover:-translate-y-2 border border-gray-100">
                <div className={`w-16 h-16 bg-${feature.color}-100 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-8 h-8 text-${feature.color}-600`} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-24 bg-gradient-to-br from-orange-50 via-white to-amber-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-block bg-orange-100 text-orange-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              Simple Process
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">How It Works</h2>
            <p className="text-xl text-gray-600 leading-relaxed">Simple steps to start your adventure</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12 relative">
            <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-1 bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600"></div>

            {[
              { num: '1', title: 'Choose Your Role', desc: 'Sign up as a tourist to explore or as a guide to share your expertise' },
              { num: '2', title: 'Get Verified', desc: 'Verify your email and, for guides, submit documents for admin approval' },
              { num: '3', title: 'Start Exploring', desc: 'Book tours, connect with guides, and create unforgettable memories' }
            ].map((step, index) => (
              <div key={index} className="text-center relative">
                <div className="relative inline-block">
                  <div className="w-24 h-24 bg-gradient-to-br from-orange-600 to-amber-600 text-white rounded-full flex items-center justify-center text-4xl font-extrabold mx-auto mb-6 shadow-xl relative z-10">
                    {step.num}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-amber-400 rounded-full blur-xl opacity-40"></div>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{step.title}</h3>
                <p className="text-gray-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section — also with mountain background */}
      <section
        className="relative text-white py-24 overflow-hidden"
        style={{
          backgroundImage: `url(${MountainsBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-orange-900/75 via-orange-700/70 to-amber-800/80"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnoiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>

        <div className="relative max-w-4xl mx-auto px-4 text-center">
          <Mountain className="w-16 h-16 mx-auto mb-6 opacity-90" />
          <h2 className="text-4xl md:text-5xl font-extrabold mb-6">Ready to Start Your Adventure?</h2>
          <p className="text-xl text-orange-50 mb-10 leading-relaxed">
            Join thousands of travelers and guides experiencing the best of Nepal
          </p>
          <Link to="/get-started" className="inline-flex items-center bg-white hover:bg-gray-50 text-orange-600 px-12 py-5 rounded-full font-bold text-lg transition-all shadow-2xl hover:shadow-3xl transform hover:scale-105">
            Get Started Today
            <Compass className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-12 mb-12">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <MapPin className="w-7 h-7 text-orange-500" />
                <span className="text-2xl font-bold">GoToGuide</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                Connecting travelers with verified local guides for unforgettable experiences in Nepal.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-5">For Tourists</h4>
              <ul className="space-y-3 text-gray-400">
                <li><button onClick={() => navigate('/tours')} className="hover:text-orange-500 transition-colors">Browse Tours</button></li>
                <li><a href="#" className="hover:text-orange-500 transition-colors">Find Guides</a></li>
                <li><a href="#" className="hover:text-orange-500 transition-colors">AI Trip Planner</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-5">For Guides</h4>
              <ul className="space-y-3 text-gray-400">
                <li><Link to="/register/guide" className="hover:text-orange-500 transition-colors">Become a Guide</Link></li>
                <li><a href="#" className="hover:text-orange-500 transition-colors">Guide Resources</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 mb-4 md:mb-0">
              © 2025 GoToGuide. All rights reserved.
            </p>
            <div className="flex space-x-8 text-gray-400 text-sm">
              <a href="#" className="hover:text-orange-500 transition-colors">Kathmandu, Nepal</a>
              <a href="#" className="hover:text-orange-500 transition-colors">+977 1234567890</a>
              <a href="#" className="hover:text-orange-500 transition-colors">info@gotoguide.com</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;