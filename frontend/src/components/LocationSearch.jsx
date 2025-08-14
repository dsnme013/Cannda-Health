'use client';

import { useState, useEffect, useRef } from 'react';
import { MapPinIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useDebounce } from '@/hooks/useDebounce';
import api from '@/lib/api';

export default function LocationSearch({ value, onChange, placeholder, compact = false }) {
  const [input, setInput] = useState(value?.name || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedInput = useDebounce(input, 300);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedInput.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const response = await api.get('/locations/autocomplete', {
          params: { q: debouncedInput }
        });
        setSuggestions(response.data);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [debouncedInput]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (suggestion) => {
    setInput(suggestion.name);
    onChange(suggestion);
    setShowSuggestions(false);
  };

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const response = await api.get('/locations/reverse', {
              params: {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              }
            });
            handleSelectSuggestion(response.data);
          } catch (error) {
            console.error('Error getting location:', error);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
        }
      );
    }
  };

  const handleClear = () => {
    setInput('');
    onChange(null);
    setSuggestions([]);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <MapPinIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          placeholder={placeholder || "Enter location..."}
          className={`w-full ${compact ? 'py-2' : 'py-3'} pl-10 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
        />
        {input && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {showSuggestions && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {/* Current Location Option */}
          <button
            onClick={handleUseCurrentLocation}
            className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center space-x-3 border-b"
          >
            <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <MapPinIcon className="h-4 w-4 text-blue-600" />
            </div>
            <span className="text-blue-600 font-medium">Use my current location</span>
          </button>

          {/* Loading State */}
          {isLoading && (
            <div className="px-4 py-3 text-gray-500">
              Searching...
            </div>
          )}

          {/* Suggestions */}
          {!isLoading && suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSelectSuggestion(suggestion)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3"
            >
              <MapPinIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
              <div>
                <div className="font-medium text-gray-900">
                  {suggestion.city || suggestion.name.split(',')[0]}
                </div>
                <div className="text-sm text-gray-500">
                  {suggestion.province || suggestion.name}
                </div>
              </div>
            </button>
          ))}

          {/* No Results */}
          {!isLoading && suggestions.length === 0 && debouncedInput.length >= 2 && (
            <div className="px-4 py-3 text-gray-500">
              No locations found
            </div>
          )}
        </div>
      )}
    </div>
  );
}