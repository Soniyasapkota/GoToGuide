
import { useState } from 'react';
import { MapPin, ChevronRight } from 'lucide-react';

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Argentina', 'Australia', 'Austria', 'Bangladesh', 
  'Belgium', 'Brazil', 'Canada', 'China', 'Denmark', 'Egypt', 'France', 'Germany', 'Greece', 
  'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Italy', 'Japan', 'Kenya', 'Mexico', 
  'Netherlands', 'New Zealand', 'Norway', 'Pakistan', 'Philippines', 'Poland', 'Portugal', 
  'Russia', 'Saudi Arabia', 'South Africa', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 
  'Thailand', 'Turkey', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Vietnam'
];

const LocationPicker = ({ value = {}, onChange }) => {
  const [location, setLocation] = useState({
    country: value.country || '',
    region: value.region || '',
    city: value.city || '',
    place: value.place || ''
  });

  const handleChange = (field, val) => {
    const updated = { ...location, [field]: val };
    setLocation(updated);
    onChange?.(updated);
  };

  const formatLocation = () => {
    const parts = [location.country, location.region, location.city, location.place].filter(Boolean);
    return parts.length > 0 ? parts.join(' > ') : 'No location set';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 px-4 py-2.5 rounded-lg">
        <MapPin className="w-4 h-4 text-orange-400" />
        <span className="font-medium">{formatLocation()}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Country</label>
          <select
            value={location.country}
            onChange={(e) => handleChange('country', e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 rounded-lg text-sm outline-none border-2 border-transparent focus:border-blue-400 transition"
          >
            <option value="">Select country...</option>
            {COUNTRIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Region/State</label>
          <input
            value={location.region}
            onChange={(e) => handleChange('region', e.target.value)}
            placeholder="e.g., California"
            className="w-full px-3 py-2 bg-gray-50 rounded-lg text-sm outline-none border-2 border-transparent focus:border-blue-400 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">City</label>
          <input
            value={location.city}
            onChange={(e) => handleChange('city', e.target.value)}
            placeholder="e.g., Los Angeles"
            className="w-full px-3 py-2 bg-gray-50 rounded-lg text-sm outline-none border-2 border-transparent focus:border-blue-400 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Specific Place</label>
          <input
            value={location.place}
            onChange={(e) => handleChange('place', e.target.value)}
            placeholder="e.g., Santa Monica Beach"
            className="w-full px-3 py-2 bg-gray-50 rounded-lg text-sm outline-none border-2 border-transparent focus:border-blue-400 transition"
          />
        </div>
      </div>
    </div>
  );
};

export default LocationPicker;
