import { useState, useEffect, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  Polyline,
  useMap
} from 'react-leaflet';
import { MapPin, Trash2, Navigation, Search } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

/* =======================
   Leaflet Icon Fix
======================= */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

/* =======================
   Custom Marker Icons
======================= */
const createCustomIcon = (color) =>
  L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background:${color};
        width:32px;
        height:32px;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        border:3px solid white;
        box-shadow:0 2px 8px rgba(0,0,0,.3);
      ">
        <div style="
          transform:rotate(45deg);
          margin-top:4px;
          margin-left:8px;
        ">📍</div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });

const startIcon = createCustomIcon('#16a34a');
const waypointIcon = createCustomIcon('#f97316');
const endIcon = createCustomIcon('#dc2626');

/* =======================
   Map Click Handler
======================= */
function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    }
  });
  return null;
}

/* =======================
   Map Center Controller
======================= */
function MapCenterController({ center, zoom }) {
  const map = useMap();
  
  useEffect(() => {
    if (center && center.lat && center.lng) {
      map.setView([center.lat, center.lng], zoom || 13);
    }
  }, [center, zoom, map]);
  
  return null;
}

/* =======================
   Main Component
======================= */
const TourMapEditor = ({ onMapDataChange, initialDestination, initialCenter, initialMarkers }) => {
  const [center, setCenter] = useState(initialCenter || [27.7172, 85.3240]);
  const [zoom, setZoom] = useState(13);
  const [markers, setMarkers] = useState(initialMarkers || []);
  const [editingMarker, setEditingMarker] = useState(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  /* =======================
     Sync with Parent
  ======================= */
  useEffect(() => {
    onMapDataChange({
      center: { lat: center[0], lng: center[1] },
      zoom,
      markers: markers.map(m => ({
        lat: m.lat,
        lng: m.lng,
        label: m.label,
        description: m.description,
        type: m.type
      }))
    });
  }, [markers, center, zoom]);

  /* =======================
     Search Destination
  ======================= */
  const handleSearchInput = async (query) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          query
        )},Nepal&format=json&limit=5`
      );

      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (result) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    const destinationName = result.display_name.split(',')[0];

    // Update map center
    setCenter([lat, lng]);
    setZoom(13);

    // Add marker at this location
    const newMarker = {
      id: Date.now(),
      lat,
      lng,
      label: destinationName,
      description: markers.length === 0 ? 'Starting point' : `Waypoint ${markers.length + 1}`,
      type: markers.length === 0 ? 'start' : 'waypoint'
    };

    // Update existing markers' types
    const updatedMarkers = markers.map((m, i) =>
      i === markers.length - 1 && m.type === 'end'
        ? { ...m, type: 'waypoint' }
        : m
    );

    // Set new marker as end if there are already markers
    if (markers.length > 0) {
      newMarker.type = 'end';
    }

    setMarkers([...updatedMarkers, newMarker]);
    setEditingMarker(newMarker.id);
    setSearchQuery('');
    setSearchResults([]);
  };

  /* =======================
     Map Click Logic
  ======================= */
  const handleMapClick = (latlng) => {
    const newMarker = {
      id: Date.now(),
      lat: latlng.lat,
      lng: latlng.lng,
      label: `Point ${markers.length + 1}`,
      description: '',
      type: markers.length === 0 ? 'start' : 'waypoint'
    };

    const updated = markers.map((m, i) =>
      i === markers.length - 1 && m.type === 'end'
        ? { ...m, type: 'waypoint' }
        : m
    );

    if (markers.length > 0) newMarker.type = 'end';

    setMarkers([...updated, newMarker]);
    setEditingMarker(newMarker.id);
  };

  /* =======================
     Marker Helpers
  ======================= */
  const updateMarker = (id, field, value) => {
    setMarkers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const deleteMarker = (id) => {
    const updated = markers.filter((m) => m.id !== id);

    if (updated.length > 0) {
      updated[0].type = 'start';
      updated[updated.length - 1].type =
        updated.length > 1 ? 'end' : 'start';

      updated.forEach((m, i) => {
        if (i > 0 && i < updated.length - 1) m.type = 'waypoint';
      });
    }

    setMarkers(updated);
    setEditingMarker(null);
  };

  const getIcon = (type) =>
    type === 'start' ? startIcon : type === 'end' ? endIcon : waypointIcon;

  /* =======================
     Render
  ======================= */
  return (
    <div className="space-y-4">
      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <Navigation className="w-5 h-5 text-blue-600 mr-3 mt-1" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">How to Use Map Editor</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Search for destinations to add route points</li>
              <li>Or click directly on the map to add points</li>
              <li>First point = Start, Middle points = Waypoints, Last point = End</li>
              <li>Edit labels and descriptions for each point below</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-lg border shadow-sm">
        <label className="text-sm font-medium text-gray-700 mb-2 block">
          Search & Add Destination
        </label>
        <div className="relative">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search for a location in Nepal..."
                className="w-full pl-12 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Search Results Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectSearchResult(result)}
                  className="w-full text-left px-4 py-3 hover:bg-orange-50 transition-colors flex items-start space-x-3 border-b border-gray-100 last:border-b-0"
                >
                  <MapPin className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">
                      {result.display_name.split(',')[0]}
                    </p>
                    <p className="text-sm text-gray-600 line-clamp-1">
                      {result.display_name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {searching && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
              <div className="w-5 h-5 border-2 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
      </div>

      {/* Map */}
      <div className="rounded-xl overflow-hidden border shadow-lg h-[500px]">
        <MapContainer 
          center={center} 
          zoom={zoom} 
          className="h-full w-full"
          key={`map-${center[0]}-${center[1]}`}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onMapClick={handleMapClick} />
          <MapCenterController center={center} zoom={zoom} />

          {markers.length > 1 && (
            <Polyline
              positions={markers.map((m) => [m.lat, m.lng])}
              color="#f97316"
              weight={3}
              dashArray="8,6"
            />
          )}

          {markers.map((m) => (
            <Marker key={m.id} position={[m.lat, m.lng]} icon={getIcon(m.type)}>
              <Popup>
                <strong>{m.label}</strong>
                <p className="text-sm">{m.description}</p>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Marker List */}
      {markers.length > 0 && (
        <div className="bg-white rounded-xl border p-6 space-y-3">
          <h3 className="font-semibold flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-orange-600" />
            Route Points ({markers.length})
          </h3>

          {markers.map((m, index) => (
            <div
              key={m.id}
              className={`border rounded-lg p-4 ${
                editingMarker === m.id ? 'border-orange-500 bg-orange-50' : ''
              }`}
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    m.type === 'start' ? 'bg-green-100 text-green-700' :
                    m.type === 'end' ? 'bg-red-100 text-red-700' :
                    'bg-orange-100 text-orange-700'
                  }`}>
                    {m.type === 'start' ? 'START' : m.type === 'end' ? 'END' : 'WAYPOINT'}
                  </span>
                  <span className="text-sm font-medium text-gray-600">
                    Point {index + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMarker(m.id)}
                  className="text-red-600 hover:bg-red-50 p-1 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <input
                className="w-full mb-2 px-3 py-2 border rounded focus:ring-2 focus:ring-orange-500"
                placeholder="Location name"
                value={m.label}
                onChange={(e) => updateMarker(m.id, 'label', e.target.value)}
              />

              <textarea
                rows="2"
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-orange-500"
                placeholder="Description (optional)"
                value={m.description}
                onChange={(e) =>
                  updateMarker(m.id, 'description', e.target.value)
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TourMapEditor;