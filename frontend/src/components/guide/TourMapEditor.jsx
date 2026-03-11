import { useState, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  Polyline,
  useMap
} from 'react-leaflet';
import { MapPin, Trash2, Navigation, Search, X, Locate } from 'lucide-react';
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
  const [showSearchResults, setShowSearchResults] = useState(false);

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
      setShowSearchResults(false);
      return;
    }

    setSearching(true);
    setShowSearchResults(true);
    
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          query
        )},Nepal&format=json&limit=8`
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
    setShowSearchResults(false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchResults(false);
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
          <Navigation className="w-5 h-5 text-blue-600 mr-3 mt-1 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">How to Use Map Editor</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Search for destinations to add route points</li>
              <li>Or click directly on the map to add points</li>
              <li>First point = Start 🟢, Middle points = Waypoints 🟠, Last point = End 🔴</li>
              <li>Edit labels and descriptions for each point below the map</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Search Section - ABOVE MAP */}
      <div className="bg-white p-4 rounded-lg border shadow-sm">
        <label className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
          <Search className="w-4 h-4 mr-2 text-orange-600" />
          Search & Add Destination
        </label>
        
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
              placeholder="Search for a location in Nepal..."
              className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            {searching && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
        </div>

        {/* Search Results - BELOW SEARCH INPUT, ABOVE MAP */}
        {showSearchResults && searchResults.length > 0 && (
          <div className="mt-3 border border-gray-200 rounded-lg bg-white max-h-64 overflow-y-auto shadow-lg">
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1 mb-2 border-b">
                <span className="text-sm font-semibold text-gray-700">
                  Found {searchResults.length} location{searchResults.length !== 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSearchResults(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectSearchResult(result)}
                  className="w-full text-left px-3 py-3 hover:bg-orange-50 rounded-lg transition-colors flex items-start space-x-3 mb-1"
                >
                  <Locate className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {result.display_name.split(',')[0]}
                    </p>
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {result.display_name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {showSearchResults && searchResults.length === 0 && !searching && searchQuery && (
          <div className="mt-3 p-4 border border-gray-200 rounded-lg bg-gray-50 text-center">
            <p className="text-sm text-gray-600">No locations found for "{searchQuery}"</p>
            <p className="text-xs text-gray-500 mt-1">Try searching with different keywords</p>
          </div>
        )}
      </div>

      {/* Map Container */}
      <div className="rounded-xl overflow-hidden border-2 border-gray-200 shadow-lg">
        <div className="h-[500px] relative">
          <MapContainer 
            center={center} 
            zoom={zoom} 
            className="h-full w-full"
            key={`map-${center[0]}-${center[1]}`}
          >
            <TileLayer 
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            <MapClickHandler onMapClick={handleMapClick} />
            <MapCenterController center={center} zoom={zoom} />

            {/* Route Line */}
            {markers.length > 1 && (
              <Polyline
                positions={markers.map((m) => [m.lat, m.lng])}
                color="#f97316"
                weight={4}
                opacity={0.7}
                dashArray="10, 8"
              />
            )}

            {/* Markers */}
            {markers.map((m, index) => (
              <Marker key={m.id} position={[m.lat, m.lng]} icon={getIcon(m.type)}>
                <Popup>
                  <div className="p-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        m.type === 'start' ? 'bg-green-100 text-green-700' :
                        m.type === 'end' ? 'bg-red-100 text-red-700' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {m.type === 'start' ? 'START' : m.type === 'end' ? 'END' : `POINT ${index + 1}`}
                      </span>
                    </div>
                    <p className="font-bold text-gray-900">{m.label}</p>
                    {m.description && (
                      <p className="text-sm text-gray-600 mt-1">{m.description}</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          
          {/* Map Overlay Info */}
          <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm px-3 py-2 rounded-lg shadow-lg z-[1000] border border-gray-200">
            <p className="text-xs text-gray-600">
              Click on map to add points • {markers.length} point{markers.length !== 1 ? 's' : ''} added
            </p>
          </div>
        </div>
      </div>

      {/* Route Points List - BELOW MAP */}
      {markers.length > 0 && (
        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-orange-600" />
              Route Points ({markers.length})
            </h3>
            <p className="text-sm text-gray-500">
              Edit labels and descriptions below
            </p>
          </div>

          <div className="space-y-3">
            {markers.map((m, index) => (
              <div
                key={m.id}
                className={`border-2 rounded-lg p-4 transition-all ${
                  editingMarker === m.id 
                    ? 'border-orange-500 bg-orange-50 shadow-md' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-3 py-1 rounded-full font-bold ${
                      m.type === 'start' ? 'bg-green-100 text-green-700' :
                      m.type === 'end' ? 'bg-red-100 text-red-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>
                      {m.type === 'start' ? '🟢 START' : m.type === 'end' ? '🔴 END' : `🟠 POINT ${index}`}
                    </span>
                    <span className="text-xs font-medium text-gray-500">
                      {m.lat.toFixed(4)}, {m.lng.toFixed(4)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMarker(m.id)}
                    className="text-red-600 hover:bg-red-100 p-2 rounded-lg transition-colors"
                    title="Delete this point"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="text-xs font-medium text-gray-700 mb-1 block">
                      Location Name *
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="e.g., Kathmandu Durbar Square"
                      value={m.label}
                      onChange={(e) => updateMarker(m.id, 'label', e.target.value)}
                      onFocus={() => setEditingMarker(m.id)}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 mb-1 block">
                      Description (Optional)
                    </label>
                    <textarea
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Add details about this location..."
                      value={m.description}
                      onChange={(e) => updateMarker(m.id, 'description', e.target.value)}
                      onFocus={() => setEditingMarker(m.id)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {markers.length === 0 && (
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
          <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900 mb-2">No Route Points Yet</h3>
          <p className="text-sm text-gray-600 mb-4">
            Start by searching for a location above or clicking on the map
          </p>
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              First = Start
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              Middle = Waypoints
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              Last = End
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TourMapEditor;