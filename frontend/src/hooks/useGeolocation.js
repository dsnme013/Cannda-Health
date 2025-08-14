import { useState, useEffect } from 'react';

export function useGeolocation() {
  const [location, setLocation] = useState({
    loading: true,
    error: null,
    coordinates: null
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation({
        loading: false,
        error: 'Geolocation is not supported',
        coordinates: null
      });
      return;
    }

    const handleSuccess = (position) => {
      setLocation({
        loading: false,
        error: null,
        coordinates: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        }
      });
    };

    const handleError = (error) => {
      setLocation({
        loading: false,
        error: error.message,
        coordinates: null
      });
    };

    const options = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, options);
  }, []);

  return location;
}