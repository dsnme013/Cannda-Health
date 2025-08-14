'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  MapPinIcon, 
  PhoneIcon, 
  ClockIcon, 
  UserGroupIcon,
  GlobeAltIcon,
  ChevronRightIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';

export default function ClinicCard({ clinic }) {
  const [showPhysicians, setShowPhysicians] = useState(false);

  const getStatusBadge = () => {
    const now = new Date();
    const day = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const hours = clinic.hours?.[day];
    
    if (!hours || hours.closed) {
      return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded">Closed</span>;
    }

    const currentTime = now.toTimeString().slice(0, 5);
    if (currentTime >= hours.open && currentTime <= hours.close) {
      return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">Open Now</span>;
    }

    return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">Closed</span>;
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {clinic.name}
            </h3>
            <div className="flex items-center text-sm text-gray-600">
              <MapPinIcon className="h-4 w-4 mr-1" />
              <span>{clinic.address}</span>
            </div>
            {clinic.distance_km && (
              <p className="text-sm font-medium text-primary-600 mt-1">
                {clinic.distance_km.toFixed(1)} km away
              </p>
            )}
          </div>
          <div className="flex flex-col items-end space-y-1">
            {getStatusBadge()}
            {clinic.pcn_name && (
              <span className="text-xs text-gray-500">PCN: {clinic.pcn_name}</span>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-2 mb-4">
          {clinic.accepts_new_patients && (
            <div className="flex items-center text-xs bg-green-50 text-green-700 px-2 py-1 rounded">
              <CheckCircleIcon className="h-3 w-3 mr-1" />
              Accepting Patients
            </div>
          )}
          {clinic.walk_in_available && (
            <div className="flex items-center text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
              <ClockIcon className="h-3 w-3 mr-1" />
              Walk-in
            </div>
          )}
          {clinic.offers_virtual && (
            <div className="flex items-center text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded">
              <GlobeAltIcon className="h-3 w-3 mr-1" />
              Virtual
            </div>
          )}
          {clinic.has_wheelchair_access && (
            <div className="flex items-center text-xs bg-gray-50 text-gray-700 px-2 py-1 rounded">
              ♿ Accessible
            </div>
          )}
        </div>

        {/* Contact Info */}
        <div className="flex items-center text-sm text-gray-600 mb-3">
          <PhoneIcon className="h-4 w-4 mr-2" />
          <a href={`tel:${clinic.phone}`} className="hover:text-primary-600">
            {clinic.phone}
          </a>
        </div>

        {/* Physicians */}
        {clinic.providers && clinic.providers.length > 0 && (
          <div className="border-t pt-3">
            <button
              onClick={() => setShowPhysicians(!showPhysicians)}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center text-sm text-gray-700">
                <UserGroupIcon className="h-4 w-4 mr-1" />
                <span>{clinic.providers.length} Healthcare Providers</span>
              </div>
              <ChevronRightIcon 
                className={`h-4 w-4 text-gray-400 transform transition-transform ${
                  showPhysicians ? 'rotate-90' : ''
                }`}
              />
            </button>
            
            {showPhysicians && (
              <div className="mt-3 space-y-2">
                {clinic.providers.slice(0, 5).map((provider, index) => (
                  <div key={index} className="text-sm pl-5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{provider.name}</span>
                      {provider.accepting_new ? (
                        <CheckCircleIcon className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircleIcon className="h-4 w-4 text-red-600" />
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      {provider.type === 'nurse' ? 'Nurse Practitioner' : 'Physician'}
                      {provider.specialties?.length > 0 && (
                        <span> • {provider.specialties[0]}</span>
                      )}
                    </div>
                  </div>
                ))}
                {clinic.providers.length > 5 && (
                  <p className="text-xs text-gray-500 pl-5">
                    +{clinic.providers.length - 5} more providers
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <Link
            href={`/clinic/${clinic.id}`}
            className="flex-1 text-center bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
          >
            View Details
          </Link>
          <Link
            href={`/appointment?clinic=${clinic.id}`}
            className="flex-1 text-center bg-white text-primary-600 border border-primary-600 py-2 px-4 rounded-lg hover:bg-primary-50 transition-colors text-sm font-medium"
          >
            Book Appointment
          </Link>
        </div>
      </div>
    </div>
  );
}