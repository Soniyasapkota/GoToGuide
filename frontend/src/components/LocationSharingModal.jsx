import { useState, useEffect, useRef } from 'react';
import { X, Navigation, Radio, MapPin as MapPinIcon, Loader } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import LiveLocationMap from './LiveLocationMap';
import toast from 'react-hot-toast';

const LocationSharingModal = ({ 
  isOpen, 
  onClose, 
  partnerId, 
  partnerName,
  myName,
  myRole 
}) => {
  const {
    liveLocation,
    setLiveLocation,
    shareLocation: shareSocketLocation,
    startLiveTracking,
    updateLiveLocation,
    stopLiveTracking
  } = useSocket();

  const [isMyTrackingActive, setIsMyTrackingActive] = useState(false);
  const [isPartnerTrackingActive, setIsPartnerTrackingActive] = useState(false);
  const [myLocation, setMyLocation] = useState(null);
  const [partnerLocation, setPartnerLocation] = useState(null);
  const [trackingInterval, setTrackingInterval] = useState(null);
  const [sharingOnce, setSharingOnce] = useState(false);

  // Handle live location updates from partner
  useEffect(() => {
    if (liveLocation && liveLocation.userId !== myLocation?.userId) {
      setPartnerLocation(liveLocation);
      setIsPartnerTrackingActive(true);
    }
  }, [liveLocation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (trackingInterval) {
        clearInterval(trackingInterval);
      }
      if (isMyTrackingActive) {
        stopLiveTracking(partnerId, myLocation?.userId);
      }
    };
  }, []);

  const handleStopLiveTracking = () => {
    if (trackingInterval) {
      clearInterval(trackingInterval);
      setTrackingInterval(null);
    }
    setIsMyTrackingActive(false);
    setMyLocation(null);
    stopLiveTracking(partnerId, 'me');
    toast.success('Live location tracking stopped');
  };

  const handleStartLiveTracking = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    setIsMyTrackingActive(true);
    startLiveTracking(partnerId, myLocation?.userId || 'me');
    toast.success('Live location tracking started');

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const initialLocation = {
          userId: 'me',
          userName: myName,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString()
        };
        setMyLocation(initialLocation);
        updateLiveLocation(partnerId, initialLocation);
      },
      (error) => {
        console.warn('Initial location error:', error.message);
        // Only stop tracking if permission is denied
        if (error.code === 1) {
          toast.error('Location permission denied - cannot track');
          handleStopLiveTracking();
        }
        // For timeout or unavailable, stay in tracking mode and wait for interval
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 5000
      }
    );

    // Update location every 5 seconds
    const interval = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locationData = {
            userId: 'me',
            userName: myName,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: new Date().toISOString()
          };
          setMyLocation(locationData);
          updateLiveLocation(partnerId, locationData);
        },
        (error) => {
          // Silently skip on timeout - don't stop tracking
          if (error.code === 3) {
            console.warn('Location update skipped - timeout');
            return;
          }
          // Only stop on permission denied
          if (error.code === 1) {
            toast.error('Location permission denied');
            handleStopLiveTracking();
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 5000
        }
      );
    }, 5000);

    setTrackingInterval(interval);
  };

  const handleShareOnce = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    setSharingOnce(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData = {
          userId: 'me',
          userName: myName,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString()
        };
        shareSocketLocation(partnerId, locationData);
        toast.success('Location shared!');
        setSharingOnce(false);
      },
      (error) => {
        console.warn('Share once error:', error.message);
        if (error.code === 1) {
          toast.error('Location permission denied');
        } else {
          toast.error('Unable to get your location - try again');
        }
        setSharingOnce(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 5000
      }
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-6 py-4 text-white flex items-center justify-between sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-bold">Location Sharing</h2>
            <p className="text-orange-100 text-sm">Share your location with {partnerName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={handleShareOnce}
              disabled={sharingOnce}
              className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
            >
              {sharingOnce ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Sharing...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-5 h-5" />
                  <span>Share Once</span>
                </>
              )}
            </button>

            {isMyTrackingActive ? (
              <button
                onClick={handleStopLiveTracking}
                className="flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
              >
                <Radio className="w-5 h-5" />
                <span>Stop Live Tracking</span>
              </button>
            ) : (
              <button
                onClick={handleStartLiveTracking}
                className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
              >
                <Radio className="w-5 h-5" />
                <span>Start Live Tracking</span>
              </button>
            )}
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className={`p-4 rounded-lg border-2 ${isMyTrackingActive ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-300'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">Your Tracking</span>
                {isMyTrackingActive ? (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-xs text-green-600">Active</span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-500">Inactive</span>
                )}
              </div>
              <p className="text-xs text-gray-600">
                {isMyTrackingActive ? 'You are sharing your location' : 'Start tracking to share your location'}
              </p>
            </div>

            <div className={`p-4 rounded-lg border-2 ${isPartnerTrackingActive ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-300'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">{partnerName}</span>
                {isPartnerTrackingActive ? (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-xs text-green-600">Active</span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-500">Inactive</span>
                )}
              </div>
              <p className="text-xs text-gray-600">
                {isPartnerTrackingActive ? 'They are sharing their location' : 'Waiting for them to share'}
              </p>
            </div>
          </div>

          {/* Map */}
          {(myLocation || partnerLocation) && (
            <LiveLocationMap
              myLocation={myLocation}
              partnerLocation={partnerLocation}
              myName={myName}
              partnerName={partnerName}
              myRole={myRole}
            />
          )}

          {/* No Active Tracking Message */}
          {!myLocation && !partnerLocation && (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <MapPinIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">No Active Location Sharing</h3>
              <p className="text-gray-600 text-sm">
                Click "Share Once" to send your current location, or "Start Live Tracking" for real-time updates.
              </p>
            </div>
          )}

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">How it works:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• <strong>Share Once:</strong> Send your current location one time</li>
              <li>• <strong>Live Tracking:</strong> Continuously share your location (updates every 5 seconds)</li>
              <li>• <strong>Privacy:</strong> Location sharing stops when you close this window or click "Stop"</li>
              <li>• <strong>Battery:</strong> Live tracking uses more battery - stop when not needed</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationSharingModal;