'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import LocationSearch from '@/components/LocationSearch';
import { MapPinIcon, VideoCameraIcon, ClockIcon, UserGroupIcon } from '@heroicons/react/24/outline';

export default function HomePage() {
  const router = useRouter();
  const [location, setLocation] = useState(null);

  const handleSearch = () => {
    if (location) {
      router.push(`/search?lat=${location.lat}&lng=${location.lng}&location=${encodeURIComponent(location.name)}`);
    }
  };

  const quickActions = [
    {
      title: 'Virtual Appointments',
      description: 'Connect with healthcare providers online',
      icon: VideoCameraIcon,
      action: () => router.push('/search?virtual=true')
    },
    {
      title: 'Walk-in Clinics',
      description: 'Find clinics accepting walk-in patients',
      icon: ClockIcon,
      action: () => router.push('/search?walkin=true')
    },
    {
      title: 'Find by Location',
      description: 'Search providers near you',
      icon: MapPinIcon,
      action: () => navigator.geolocation.getCurrentPosition(
        (position) => {
          router.push(`/search?lat=${position.coords.latitude}&lng=${position.coords.longitude}`);
        }
      )
    },
    {
      title: 'Accepting Patients',
      description: 'Clinics accepting new patients',
      icon: UserGroupIcon,
      action: () => router.push('/search?accepting=true')
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-900 mb-6">
              Find Healthcare Providers Near You
            </h1>
            <p className="text-xl text-gray-600 mb-12">
              Search for clinics, doctors, and nurse practitioners in your area
            </p>

            {/* Search Box */}
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-lg shadow-xl p-6">
                <LocationSearch
                  value={location}
                  onChange={setLocation}
                  placeholder="Enter city, postal code, or address..."
                  className="mb-4"
                />
                <button
                  onClick={handleSearch}
                  disabled={!location}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  Search Providers
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          Quick Access
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={action.action}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow text-left"
            >
              <action.icon className="h-12 w-12 text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {action.title}
              </h3>
              <p className="text-gray-600">
                {action.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Emergency Info */}
      <div className="bg-red-50 border-t border-red-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center space-x-4">
            <span className="text-red-600 font-bold text-lg">Emergency?</span>
            <span className="text-gray-700">Call 911 immediately</span>
            <span className="text-gray-500">|</span>
            <span className="text-gray-700">Telehealth: 1-866-797-0000</span>
          </div>
        </div>
      </div>
    </div>
  );
}