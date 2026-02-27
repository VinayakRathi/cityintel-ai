import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';

const API_URL = process.env.REACT_APP_API_URL;

function GrievanceMap() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  const [grievances, setGrievances] = useState([]);
  const center = [
    parseFloat(process.env.REACT_APP_MAP_CENTER_LAT) || 28.6139,
    parseFloat(process.env.REACT_APP_MAP_CENTER_LNG) || 77.2090
  ];

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  useEffect(() => {
    fetchGrievances();
  }, []);

  const fetchGrievances = async () => {
    try {
      const response = await axios.get(`${API_URL}/grievances`);
      setGrievances(response.data);
    } catch (error) {
      console.error('Error fetching grievances:', error);
    }
  };

  const getMarkerColor = (priority) => {
    if (priority >= 8) return 'red';
    if (priority >= 6) return 'orange';
    if (priority >= 4) return 'yellow';
    return 'green';
  };

  return (
    <div className="h-screen w-full relative">
      <div className="absolute top-4 right-4 z-[1000] flex gap-2">
        <button
          onClick={() => navigate(user.role === 'admin' ? '/admin' : '/dashboard')}
          className="px-4 py-2 bg-white shadow-lg rounded-md hover:bg-gray-100 transition"
        >
          Dashboard
        </button>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-500 text-white shadow-lg rounded-md hover:bg-red-600 transition"
        >
          Logout
        </button>
      </div>
      <MapContainer center={center} zoom={13} className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {grievances.map(grievance => (
          <CircleMarker
            key={grievance._id}
            center={[grievance.location.coordinates[1], grievance.location.coordinates[0]]}
            radius={10}
            fillColor={getMarkerColor(grievance.priorityScore)}
            color={getMarkerColor(grievance.priorityScore)}
            fillOpacity={0.7}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-bold">{grievance.title}</h3>
                <p className="text-sm">{grievance.description}</p>
                <p className="text-xs mt-2">Priority: {grievance.priorityScore}</p>
                <p className="text-xs">Status: {grievance.status}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

export default GrievanceMap;
