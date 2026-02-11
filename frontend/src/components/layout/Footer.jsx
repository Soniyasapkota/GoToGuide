import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone, Facebook, Instagram, Twitter } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* About */}
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <MapPin className="w-6 h-6 text-orange-500" />
              <span className="text-xl font-bold">GoToGuide</span>
            </div>
            <p className="text-gray-400 text-sm">
              Connecting travelers with verified local guides for unforgettable experiences in Nepal.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/tours" className="hover:text-orange-500 transition-colors">
                  Browse Tours
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-orange-500 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-orange-500 transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-orange-500 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* For Guides */}
          <div>
            <h4 className="font-bold mb-3">For Guides</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/become-guide" className="hover:text-orange-500 transition-colors">
                  Become a Guide
                </Link>
              </li>
              <li>
                <Link to="/guide-resources" className="hover:text-orange-500 transition-colors">
                  Resources
                </Link>
              </li>
              <li>
                <Link to="/guide-policies" className="hover:text-orange-500 transition-colors">
                  Policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold mb-3">Contact</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-center">
                <MapPin className="w-4 h-4 mr-2 text-orange-500" />
                Kathmandu, Nepal
              </li>
              <li className="flex items-center">
                <Phone className="w-4 h-4 mr-2 text-orange-500" />
                +977 1234567890
              </li>
              <li className="flex items-center">
                <Mail className="w-4 h-4 mr-2 text-orange-500" />
                info@gotoguide.com
              </li>
            </ul>
            
            {/* Social Links */}
            <div className="flex items-center space-x-4 mt-4">
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-6 text-center">
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} GoToGuide. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;