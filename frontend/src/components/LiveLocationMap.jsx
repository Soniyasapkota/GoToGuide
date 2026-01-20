
import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, MapPin as MapPinIcon, User } from 'lucide-react';

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Custom marker icons
const createCustomIcon = (color, isUser = false) => {
  const svgIcon = `
    <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18" fill="${color}" stroke="white" stroke-width="3"/>
      <circle cx="20" cy="20" r="8" fill="white"/>
      ${isUser ? '<circle cx="20" cy="20" r="5" fill="' + color + '"/>' : ''}
    </svg>
  `;
  
  return L.divIcon({
    html: svgIcon,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
  });
};

const touristIcon = createCustomIcon('#3b82f6', true); // Blue for tourist
const guideIcon = createCustomIcon('#f97316', false); // Orange for guide

// Component to auto-center map when markers update
function MapUpdater({ myLocation, partnerLocation }) {
  const map = useMap();

  useEffect(() => {
    if (myLocation && partnerLocation) {
      const bounds = L.latLngBounds([
        [myLocation.lat, myLocation.lng],
        [partnerLocation.lat, partnerLocation.lng]
      ]);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (myLocation) {
      map.setView([myLocation.lat, myLocation.lng], 15);
    }
  }, [myLocation, partnerLocation, map]);

  return null;
}

const LiveLocationMap = ({ 
  myLocation, 
  partnerLocation, 
  myName, 
  partnerName,
  myRole 
}) => {
  const [center, setCenter] = useState([27.7172, 85.3240]); // Default: Kathmandu
  const [distance, setDistance] = useState(null);

  useEffect(() => {
    if (myLocation) {
      setCenter([myLocation.lat, myLocation.lng]);
    }
  }, [myLocation]);

  // Calculate distance between two points
  useEffect(() => {
    if (myLocation && partnerLocation) {
      const R = 6371; // Earth's radius in km
      const dLat = (partnerLocation.lat - myLocation.lat) * Math.PI / 180;
      const dLon = (partnerLocation.lng - myLocation.lng) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(myLocation.lat * Math.PI / 180) * 
        Math.cos(partnerLocation.lat * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const d = R * c;
      
      if (d < 1) {
        setDistance(`${Math.round(d * 1000)} meters`);
      } else {
        setDistance(`${d.toFixed(2)} km`);
      }
    }
  }, [myLocation, partnerLocation]);

  return (
    <div className="space-y-4">
      {/* Map Controls Info */}
      <div className="bg-gradient-to-r from-blue-50 to-orange-50 rounded-lg p-4 border border-blue-200">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-600">You ({myRole})</p>
              <p className="font-semibold text-sm text-gray-900">{myName}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-orange-600 rounded-full flex items-center justify-center">
              <MapPinIcon className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-600">{myRole === 'TOURIST' ? 'Guide' : 'Tourist'}</p>
              <p className="font-semibold text-sm text-gray-900">{partnerName}</p>
            </div>
          </div>
        </div>

        {distance && (
          <div className="mt-3 pt-3 border-t border-blue-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Distance between you:</span>
              <span className="text-sm font-bold text-blue-600">{distance}</span>
            </div>
          </div>
        )}
      </div>

      {/* Map */}
      <div className="rounded-xl overflow-hidden border-2 border-gray-300 shadow-lg">
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: '500px', width: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />

          {/* My Location Marker */}
          {myLocation && (
            <Marker 
              position={[myLocation.lat, myLocation.lng]}
              icon={myRole === 'TOURIST' ? touristIcon : guideIcon}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-bold text-blue-600">📍 You</p>
                  <p className="text-sm">{myName}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Updated: {new Date(myLocation.timestamp).toLocaleTimeString()}
                  </p>
                  {myLocation.accuracy && (
                    <p className="text-xs text-gray-500">
                      Accuracy: ±{Math.round(myLocation.accuracy)}m
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {/* Partner Location Marker */}
          {partnerLocation && (
            <Marker 
              position={[partnerLocation.lat, partnerLocation.lng]}
              icon={myRole === 'TOURIST' ? guideIcon : touristIcon}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-bold text-orange-600">
                    📍 {myRole === 'TOURIST' ? 'Guide' : 'Tourist'}
                  </p>
                  <p className="text-sm">{partnerName}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Updated: {new Date(partnerLocation.timestamp).toLocaleTimeString()}
                  </p>
                  {partnerLocation.accuracy && (
                    <p className="text-xs text-gray-500">
                      Accuracy: ±{Math.round(partnerLocation.accuracy)}m
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {/* Line connecting both locations */}
          {myLocation && partnerLocation && (
            <Polyline
              positions={[
                [myLocation.lat, myLocation.lng],
                [partnerLocation.lat, partnerLocation.lng]
              ]}
              pathOptions={{ 
                color: '#6366f1', 
                weight: 3,
                dashArray: '10, 10',
                opacity: 0.7
              }}
            />
          )}

          <MapUpdater myLocation={myLocation} partnerLocation={partnerLocation} />
        </MapContainer>
      </div>

      {/* Location Status */}
      <div className="grid grid-cols-2 gap-4">
        <div className={`p-3 rounded-lg border-2 ${myLocation ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-300'}`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Your Location</span>
            {myLocation ? (
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-green-600">Live</span>
              </div>
            ) : (
              <span className="text-xs text-gray-500">Inactive</span>
            )}
          </div>
          {myLocation && (
            <p className="text-xs text-gray-600 mt-1">
              {myLocation.lat.toFixed(6)}, {myLocation.lng.toFixed(6)}
            </p>
          )}
        </div>

        <div className={`p-3 rounded-lg border-2 ${partnerLocation ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-300'}`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{partnerName}</span>
            {partnerLocation ? (
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-green-600">Live</span>
              </div>
            ) : (
              <span className="text-xs text-gray-500">Inactive</span>
            )}
          </div>
          {partnerLocation && (
            <p className="text-xs text-gray-600 mt-1">
              {partnerLocation.lat.toFixed(6)}, {partnerLocation.lng.toFixed(6)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveLocationMap;