import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to update map center when coordinates change
function MapUpdater({ center }) {
  const map = useMap();
  
  useEffect(() => {
    if (center[0] && center[1]) {
      map.setView(center, 15);
    }
  }, [center, map]);
  
  return null;
}

const LocationMap = ({ latitude, longitude, onLocationSelect }) => {
  const mapRef = useRef(null);
  
  // Default center (Delhi)
  const defaultCenter = [
    parseFloat(process.env.REACT_APP_MAP_CENTER_LAT) || 28.6139,
    parseFloat(process.env.REACT_APP_MAP_CENTER_LNG) || 77.2090
  ];
  
  // Use provided coordinates or default
  const center = latitude && longitude 
    ? [parseFloat(latitude), parseFloat(longitude)]
    : defaultCenter;
  
  const hasLocation = latitude && longitude;

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-3">
        <div className="flex items-center gap-2 text-white">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h3 className="font-semibold">Problem Location</h3>
        </div>
        {hasLocation && (
          <p className="text-xs text-indigo-100 mt-1">
            📍 {latitude}, {longitude}
          </p>
        )}
      </div>
      
      <div className="relative">
        <MapContainer
          center={center}
          zoom={hasLocation ? 15 : 12}
          style={{ height: '300px', width: '100%' }}
          className="z-0"
          ref={mapRef}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          
          <MapUpdater center={center} />
          
          {hasLocation && (
            <Marker position={center}>
              <Popup>
                <div className="text-center">
                  <div className="font-semibold text-gray-900">Problem Location Selected</div>
                  <div className="text-xs text-gray-600 mt-1">
                    {latitude}, {longitude}
                  </div>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
        
        {!hasLocation && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-10 pointer-events-none z-10">
            <div className="bg-white px-4 py-2 rounded-lg shadow-lg">
              <p className="text-sm text-gray-700 font-medium">📍 Click "Use Current Location" to mark the problem area</p>
            </div>
          </div>
        )}
      </div>
      
      {hasLocation && (
        <div className="bg-green-50 border-t border-green-200 px-4 py-2">
          <div className="flex items-center gap-2 text-green-700 text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">Location marked successfully</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationMap;
