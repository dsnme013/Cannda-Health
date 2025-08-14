'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export default function Map({ center, results, radius, onMarkerClick }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markers = useRef([]);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: center ? [center.lng, center.lat] : [-114.0719, 51.0447],
      zoom: center ? 12 : 10,
    });

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add geolocate control
    const geolocate = new mapboxgl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    });

    map.current.addControl(geolocate, 'top-right');

    geolocate.on('geolocate', (e) => {
      setUserLocation({
        lat: e.coords.latitude,
        lng: e.coords.longitude
      });
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [center]);

  // Update center when it changes
  useEffect(() => {
    if (map.current && center) {
      map.current.flyTo({
        center: [center.lng, center.lat],
        zoom: 12,
        duration: 1500
      });
    }
  }, [center]);

  // Add/update markers
  useEffect(() => {
    if (!map.current || !results) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Add new markers
    results.forEach((clinic) => {
      // Create marker element
      const el = document.createElement('div');
      el.className = 'marker';
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.backgroundImage = 'url(data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22%232563eb%22%3E%3Cpath%20d%3D%22M12%202C8.13%202%205%205.13%205%209c0%205.25%207%2013%207%2013s7-7.75%207-13c0-3.87-3.13-7-7-7zm0%209.5c-1.38%200-2.5-1.12-2.5-2.5s1.12-2.5%202.5-2.5%202.5%201.12%202.5%202.5-1.12%202.5-2.5%202.5z%22%2F%3E%3C%2Fsvg%3E)';
      el.style.backgroundSize = 'cover';
      el.style.cursor = 'pointer';

      // Create popup
      const popup = new mapboxgl.Popup({ offset: 25 })
        .setHTML(`
          <div class="p-3 min-w-[200px]">
            <h3 class="font-semibold text-gray-900">${clinic.name}</h3>
            <p class="text-sm text-gray-600 mt-1">${clinic.address}</p>
            <p class="text-sm text-gray-600">${clinic.city}, ${clinic.province}</p>
            <div class="mt-2 space-y-1">
              ${clinic.accepts_new_patients ? '<span class="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs rounded">Accepting Patients</span>' : ''}
              ${clinic.walk_in_available ? '<span class="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">Walk-in</span>' : ''}
              ${clinic.offers_virtual ? '<span class="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">Virtual</span>' : ''}
            </div>
            <p class="text-sm font-semibold text-primary-600 mt-2">
              ${clinic.distance_km ? `${clinic.distance_km.toFixed(1)} km away` : ''}
            </p>
            <button onclick="window.location.href='/clinic/${clinic.id}'" class="mt-3 w-full bg-primary-600 text-white px-3 py-1 rounded text-sm hover:bg-primary-700">
              View Details
            </button>
          </div>
        `);

      // Create marker
      const marker = new mapboxgl.Marker(el)
        .setLngLat([clinic.lng, clinic.lat])
        .setPopup(popup)
        .addTo(map.current);

      // Add click handler
      el.addEventListener('click', () => {
        if (onMarkerClick) {
          onMarkerClick(clinic);
        }
      });

      markers.current.push(marker);
    });

    // Fit map to show all markers
    if (results.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      
      results.forEach(clinic => {
        bounds.extend([clinic.lng, clinic.lat]);
      });

      if (center) {
        bounds.extend([center.lng, center.lat]);
      }

      map.current.fitBounds(bounds, {
        padding: { top: 50, bottom: 50, left: 50, right: 50 },
        maxZoom: 14
      });
    }
  }, [results, onMarkerClick]);

  // Draw radius circle
  useEffect(() => {
    if (!map.current || !center || !radius) return;

    const sourceId = 'radius-circle';
    const layerId = 'radius-circle-layer';

    // Remove existing circle if any
    if (map.current.getLayer(layerId)) {
      map.current.removeLayer(layerId);
    }
    if (map.current.getSource(sourceId)) {
      map.current.removeSource(sourceId);
    }

    // Create circle GeoJSON
    const createGeoJSONCircle = (center, radiusInKm, points = 64) => {
      const coords = {
        latitude: center.lat,
        longitude: center.lng
      };

      const km = radiusInKm;
      const ret = [];
      const distanceX = km / (111.320 * Math.cos(coords.latitude * Math.PI / 180));
      const distanceY = km / 110.574;

      for (let i = 0; i < points; i++) {
        const theta = (i / points) * (2 * Math.PI);
        const x = distanceX * Math.cos(theta);
        const y = distanceY * Math.sin(theta);

        ret.push([coords.longitude + x, coords.latitude + y]);
      }
      ret.push(ret[0]);

      return {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [ret]
        }
      };
    };

    // Add circle source and layer
    map.current.addSource(sourceId, {
      type: 'geojson',
      data: createGeoJSONCircle(center, radius)
    });

    map.current.addLayer({
      id: layerId,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': '#3b82f6',
        'fill-opacity': 0.1
      }
    });

    map.current.addLayer({
      id: `${layerId}-border`,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': '#3b82f6',
        'line-width': 2,
        'line-dasharray': [2, 2]
      }
    });

    return () => {
      if (map.current?.getLayer(layerId)) {
        map.current.removeLayer(layerId);
        map.current.removeLayer(`${layerId}-border`);
      }
      if (map.current?.getSource(sourceId)) {
        map.current.removeSource(sourceId);
      }
    };
  }, [center, radius]);

  return (
    <div ref={mapContainer} className="w-full h-full min-h-[400px]" />
  );
}