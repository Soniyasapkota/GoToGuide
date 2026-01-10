import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Users, Shield, MessageCircle, Star, ArrowRight } from 'lucide-react';
import Button from '../components/common/Button';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Shield,
      title: 'Verified Guides',
      description: 'All guides are verified by admins with proper licensing and certification'
    },
    {
      icon: MapPin,
      title: 'Real-time Location',
      description: 'Track your guide and get live location updates during your tour'
    },
    {
      icon: MessageCircle,
      title: 'Instant Communication',
      description: 'Chat with your guide in real-time for better coordination'
    },
    {
      icon: Star,
      title: 'Trusted Reviews',
      description: 'Read authentic reviews from travelers who have experienced the tours'
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <MapPin className="text-blue-600" size={32} />
              <span className="text-2xl font-bold text-gray-900">GoToGuide</span>
            </div>
            <div className="flex gap-4">
              <Button variant="outline" onClick={() => navigate('/login')}>
                Login
              </Button>
              <Button onClick={() => navigate('/register')}>
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl font-bold mb-6 leading-tight">
                Discover Nepal with Verified Local Guides
              </h1>
              <p className="text-xl mb-8 text-blue-100">
                Connect with trusted guides, book amazing tours, and experience the beauty of Nepal safely and efficiently.
              </p>
              <div className="flex gap-4">
                <Button 
                  variant="secondary" 
                  onClick={() => navigate('/register')}
                  className="bg-white text-blue-600 hover:bg-gray-100"
                >
                  Register Now
                  <ArrowRight size={20} />
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/tours')}
                  className="border-white text-white hover:bg-white/10"
                >
                  Explore Tours
                </Button>
              </div>
            </div>
            <div className="hidden md:block">
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2">500+</div>
                    <div className="text-blue-100">Verified Guides</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2">1000+</div>
                    <div className="text-blue-100">Happy Tourists</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2">200+</div>
                    <div className="text-blue-100">Amazing Tours</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2">4.8★</div>
                    <div className="text-blue-100">Average Rating</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Choose GoToGuide?
            </h2>
            <p className="text-xl text-gray-600">
              Your trusted platform for safe and memorable travel experiences
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow">
                  <div className="bg-blue-100 w-14 h-14 rounded-lg flex items-center justify-center mb-4">
                    <Icon className="text-blue-600" size={28} />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Start Your Adventure?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of travelers who trust GoToGuide for their Nepal adventures
          </p>
          <Button 
            variant="secondary" 
            onClick={() => navigate('/register')}
            className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-4"
          >
            Create Your Account
            <ArrowRight size={24} />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <MapPin size={28} />
                <span className="text-xl font-bold">GoToGuide</span>
              </div>
              <p className="text-gray-400">
                Your trusted travel companion in Nepal
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="/tours" className="hover:text-white">Browse Tours</a></li>
                <li><a href="/guides" className="hover:text-white">Find Guides</a></li>
                <li><a href="/about" className="hover:text-white">About Us</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="/help" className="hover:text-white">Help Center</a></li>
                <li><a href="/contact" className="hover:text-white">Contact Us</a></li>
                <li><a href="/faq" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="/privacy" className="hover:text-white">Privacy Policy</a></li>
                <li><a href="/terms" className="hover:text-white">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 GoToGuide. Final Year Project by Soniya Sapkota</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;