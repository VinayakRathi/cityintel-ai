import React, { useState, useEffect, useMemo } from 'react';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { useNavigate } from 'react-router-dom';

const GOOGLE_MAPS_API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '';

// Priority color mapping
const PRIORITY_COLORS = {
  high: '#FF0000',
  medium: '#FFC107',
  low: '#28A745'
};

// Get priority level from priorityScore
const getPriorityLevel = (priorityScore) => {
  if (priorityScore >= 7) return 'high';
  if (priorityScore >= 5) return 'medium';
  return 'low';
};

// Get color based on priority
const getPriorityColor = (priorityScore) => {
  const level = getPriorityLevel(priorityScore);
  return PRIORITY_COLORS[level];
};

// Create custom marker icon (circular dot)
const createMarkerIcon = (priorityScore, reportCount) => {
  const color = getPriorityColor(priorityScore);
  const size = Math.min(20 + (reportCount * 2), 40); // Scale based on reportCount
  
  return {
    path: window.google.maps.SymbolPath.CIRCLE,
    fillColor: color,
    fillOpacity: 0.8,
    strokeColor: '#ffffff',
    strokeWeight: 2,
    scale: size / 2,
  };
};

function HeatmapView({ tickets, defaultCenter, defaultZoom = 13, userRole, userWard }) {
  const navigate = useNavigate();
  const [map, setMap] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [markerClusterer, setMarkerClusterer] = useState(null);

  // Filter tickets based on role and ward
  const filteredTickets = useMemo(() => {
    if (!tickets || tickets.length === 0) return [];

    // JE: Only show tickets from their assigned ward
    if (userRole === 'technician' && userWard) {
      return tickets.filter(ticket => ticket.wardNumber === userWard);
    }

    // Admin: Show all tickets (or filter by jurisdiction if needed)
    return tickets;
  }, [tickets, userRole, userWard]);

  // Create markers with proper coordinates
  const markers = useMemo(() => {
    return filteredTickets
      .filter(ticket => {
        // Ensure ticket has valid coordinates
        return ticket.location && 
               ticket.location.coordinates && 
               ticket.location.coordinates.length === 2 &&
               !isNaN(ticket.location.coordinates[0]) &&
               !isNaN(ticket.location.coordinates[1]);
      })
      .map(ticket => ({
        id: ticket._id,
        position: {
          lat: ticket.location.coordinates[1], // MongoDB stores [lng, lat]
          lng: ticket.location.coordinates[0]
        },
        ticket: ticket
      }));
  }, [filteredTickets]);

  // Initialize marker clusterer when map loads
  useEffect(() => {
    if (map && window.google && markers.length > 0) {
      // Clear existing clusterer
      if (markerClusterer) {
        markerClusterer.clearMarkers();
      }

      // Create marker instances
      const googleMarkers = markers.map(markerData => {
        const marker = new window.google.maps.Marker({
          position: markerData.position,
          icon: createMarkerIcon(
            markerData.ticket.priorityScore || 4,
            markerData.ticket.reportCount || 1
          ),
          title: markerData.ticket.title,
        });

        // Add click listener
        marker.addListener('click', () => {
          setSelectedTicket(markerData.ticket);
        });

        return marker;
      });

      // Create clusterer
      const clusterer = new MarkerClusterer({
        map,
        markers: googleMarkers,
        renderer: {
          render: ({ count, position }) => {
            // Calculate total reportCount for cluster
            const clusterMarkers = googleMarkers.filter(m => {
              const markerPos = m.getPosition();
              return markerPos && 
                     Math.abs(markerPos.lat() - position.lat()) < 0.01 &&
                     Math.abs(markerPos.lng() - position.lng()) < 0.01;
            });
            
            const totalReports = clusterMarkers.reduce((sum, m) => {
              const markerData = markers.find(md => 
                md.position.lat === m.getPosition().lat() &&
                md.position.lng === m.getPosition().lng()
              );
              return sum + (markerData?.ticket?.reportCount || 1);
            }, 0);

            return new window.google.maps.Marker({
              position,
              icon: {
                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                  <svg xmlns="http://www.w3.org/2000/svg" width="50" height="50">
                    <circle cx="25" cy="25" r="20" fill="#4F46E5" stroke="white" stroke-width="3" opacity="0.9"/>
                    <text x="25" y="30" font-size="14" font-weight="bold" fill="white" text-anchor="middle">${totalReports}</text>
                  </svg>
                `)}`,
                scaledSize: new window.google.maps.Size(50, 50),
              },
              label: {
                text: String(count),
                color: 'white',
                fontSize: '12px',
                fontWeight: 'bold',
              },
              zIndex: Number(window.google.maps.Marker.MAX_ZINDEX) + count,
            });
          },
        },
      });

      setMarkerClusterer(clusterer);

      return () => {
        if (clusterer) {
          clusterer.clearMarkers();
        }
      };
    }
  }, [map, markers]);

  const handleViewDetails = (ticketId) => {
    navigate(`/ticket/${ticketId}`);
  };

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-600 font-semibold">Google Maps API Key not configured</p>
        <p className="text-sm text-red-500 mt-2">
          Please add REACT_APP_GOOGLE_MAPS_API_KEY to your .env file
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY}>
        <GoogleMap
          mapContainerStyle={{ width: '100%', height: '100%' }}
          center={defaultCenter}
          zoom={defaultZoom}
          onLoad={setMap}
          options={{
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: true,
          }}
        >
          {/* InfoWindow for selected ticket */}
          {selectedTicket && (
            <InfoWindow
              position={{
                lat: selectedTicket.location.coordinates[1],
                lng: selectedTicket.location.coordinates[0],
              }}
              onCloseClick={() => setSelectedTicket(null)}
            >
              <div className="p-2 max-w-xs">
                <h3 className="font-bold text-gray-900 mb-2 text-sm">
                  {selectedTicket.title}
                </h3>
                <div className="space-y-1 text-xs text-gray-600">
                  <p>
                    <span className="font-semibold">ID:</span> {selectedTicket._id.slice(-6)}
                  </p>
                  <p>
                    <span className="font-semibold">Category:</span>{' '}
                    {selectedTicket.category || selectedTicket.issueType || 'N/A'}
                  </p>
                  <p>
                    <span className="font-semibold">Priority:</span>{' '}
                    <span
                      className={`px-2 py-0.5 rounded text-white text-xs ${
                        getPriorityLevel(selectedTicket.priorityScore) === 'high'
                          ? 'bg-red-500'
                          : getPriorityLevel(selectedTicket.priorityScore) === 'medium'
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                    >
                      {getPriorityLevel(selectedTicket.priorityScore).toUpperCase()}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold">Reports:</span> {selectedTicket.reportCount || 1}
                  </p>
                </div>
                <button
                  onClick={() => handleViewDetails(selectedTicket._id)}
                  className="mt-3 w-full bg-indigo-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-indigo-700 transition"
                >
                  View Full Details
                </button>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </LoadScript>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 text-xs">
        <h4 className="font-bold text-gray-900 mb-2">Priority Legend</h4>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span className="text-gray-700">High Priority (7-10)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span className="text-gray-700">Medium Priority (5-6)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-gray-700">Low Priority (1-4)</span>
          </div>
        </div>
        <p className="text-gray-500 mt-2 text-xs">
          Dot size indicates report count
        </p>
      </div>

      {/* Ticket count badge */}
      <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg px-4 py-2">
        <p className="text-sm font-semibold text-gray-900">
          {filteredTickets.length} Ticket{filteredTickets.length !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
}

export default HeatmapView;
