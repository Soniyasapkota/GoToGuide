import { Link } from 'react-router-dom';
import { MapPin, Mail, Phone, Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          
          {/* ════════════════════════════════════════ */}
          {/* ABOUT SECTION                            */}
          {/* ════════════════════════════════════════ */}
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="bg-gradient-to-br from-orange-500 to-rose-500 p-2 rounded-xl">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-black">GoToGuide</span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Connecting travelers with verified local guides for unforgettable experiences in Nepal. Your journey, our expertise.
            </p>
            
            {/* Social Links */}
            <div className="flex items-center space-x-3 mt-6">
              <a 
                href="https://facebook.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-gray-800 p-2 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-gray-700 transition-all"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-gray-800 p-2 rounded-lg text-gray-400 hover:text-pink-500 hover:bg-gray-700 transition-all"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a 
                href="https://twitter.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-gray-800 p-2 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-gray-700 transition-all"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a 
                href="https://linkedin.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-gray-800 p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-gray-700 transition-all"
              >
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* ════════════════════════════════════════ */}
          {/* QUICK LINKS                              */}
          {/* ════════════════════════════════════════ */}
          <div>
            <h4 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/tours" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Browse Tours
                </Link>
              </li>
              <li>
                <Link to="/social" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Social Hub
                </Link>
              </li>
              <li>
                <Link to="/trips" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Trip Groups
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* ════════════════════════════════════════ */}
          {/* FOR GUIDES                               */}
          {/* ════════════════════════════════════════ */}
          <div>
            <h4 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">For Guides</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/register/guide" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Become a Guide
                </Link>
              </li>
              <li>
                <Link to="/guide-resources" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Resources
                </Link>
              </li>
              <li>
                <Link to="/guide-policies" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  Policies
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-gray-400 hover:text-orange-400 transition-colors flex items-center group">
                  <span className="mr-2 text-orange-500 group-hover:translate-x-1 transition-transform">→</span>
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* ════════════════════════════════════════ */}
          {/* CONTACT INFO                             */}
          {/* ════════════════════════════════════════ */}
          <div>
            <h4 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Contact Us</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start text-gray-400">
                <MapPin className="w-4 h-4 mr-3 mt-1 text-orange-500 flex-shrink-0" />
                <span>Thamel, Kathmandu<br />Nepal 44600</span>
              </li>
              <li className="flex items-center text-gray-400">
                <Phone className="w-4 h-4 mr-3 text-orange-500 flex-shrink-0" />
                <a href="tel:+9771234567890" className="hover:text-orange-400 transition-colors">
                  +977 1234567890
                </a>
              </li>
              <li className="flex items-center text-gray-400">
                <Mail className="w-4 h-4 mr-3 text-orange-500 flex-shrink-0" />
                <a href="mailto:info@gotoguide.com" className="hover:text-orange-400 transition-colors">
                  info@gotoguide.com
                </a>
              </li>
            </ul>

            {/* Newsletter (Optional) */}
            <div className="mt-6">
              <p className="text-xs text-gray-400 mb-2">Subscribe to our newsletter</p>
              <div className="flex">
                <input
                  type="email"
                  placeholder="Your email"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-l-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                />
                <button className="bg-gradient-to-r from-orange-500 to-rose-500 text-white px-4 py-2 rounded-r-lg text-sm font-bold hover:opacity-90 transition-opacity">
                  →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════ */}
        {/* BOTTOM BAR                               */}
        {/* ════════════════════════════════════════ */}
        <div className="border-t border-gray-800 pt-6 mt-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-gray-400">
              © {currentYear} GoToGuide. All rights reserved.
            </p>
            
            {/* Legal Links */}
            <div className="flex items-center space-x-6 text-sm text-gray-400">
              <Link to="/privacy" className="hover:text-orange-400 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-orange-400 transition-colors">
                Terms of Service
              </Link>
              <Link to="/cookies" className="hover:text-orange-400 transition-colors">
                Cookie Policy
              </Link>
            </div>
          </div>

          {/* Made with love */}
          <p className="text-center text-xs text-gray-500 mt-4">
            Made with ❤️ in Nepal 🇳🇵
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;