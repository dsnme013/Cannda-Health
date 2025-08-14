'use client';

import { useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';

export default function FilterPanel({ filters, onChange, resultCount }) {
  const [expandedSections, setExpandedSections] = useState({
    access: true,
    services: true,
    providers: false,
    languages: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleFilterChange = (filterName, value) => {
    onChange({
      ...filters,
      [filterName]: value
    });
  };

  const languages = [
    'English', 'French', 'Spanish', 'Mandarin', 'Cantonese', 
    'Punjabi', 'Hindi', 'Arabic', 'Tagalog', 'Vietnamese'
  ];

  const specialties = [
    'Family Medicine', 'Internal Medicine', 'Pediatrics', 
    'Obstetrics & Gynecology', 'Psychiatry', 'Cardiology',
    'Dermatology', 'Endocrinology', 'Gastroenterology',
    'Neurology', 'Orthopedics', 'Ophthalmology'
  ];

  return (
    <div className="p-4 bg-white h-full">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Filters</h2>
        <p className="text-sm text-gray-600">
          {resultCount > 0 ? `${resultCount} results found` : 'No filters applied'}
        </p>
      </div>

      {/* Search Radius */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Search Radius: {filters.radius}km
        </label>
        <input
          type="range"
          min="1"
          max="50"
          value={filters.radius}
          onChange={(e) => handleFilterChange('radius', parseInt(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>1km</span>
          <span>25km</span>
          <span>50km</span>
        </div>
      </div>

      {/* Access & Availability */}
      <div className="mb-6">
        <button
          onClick={() => toggleSection('access')}
          className="flex items-center justify-between w-full text-left mb-3"
        >
          <h3 className="text-sm font-semibold text-gray-900">Access & Availability</h3>
          {expandedSections.access ? 
            <ChevronUpIcon className="h-4 w-4 text-gray-500" /> : 
            <ChevronDownIcon className="h-4 w-4 text-gray-500" />
          }
        </button>
        
        {expandedSections.access && (
          <div className="space-y-3">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.acceptingNewPatients}
                onChange={(e) => handleFilterChange('acceptingNewPatients', e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Accepting New Patients</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.virtualAppointments}
                onChange={(e) => handleFilterChange('virtualAppointments', e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Virtual Appointments</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.walkInAvailable}
                onChange={(e) => handleFilterChange('walkInAvailable', e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Walk-in Available</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.wheelchairAccess}
                onChange={(e) => handleFilterChange('wheelchairAccess', e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Wheelchair Accessible</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.openAfterHours}
                onChange={(e) => handleFilterChange('openAfterHours', e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Open After Hours</span>
            </label>
          </div>
        )}
      </div>

      {/* Provider Type */}
      <div className="mb-6">
        <button
          onClick={() => toggleSection('providers')}
          className="flex items-center justify-between w-full text-left mb-3"
        >
          <h3 className="text-sm font-semibold text-gray-900">Provider Type</h3>
          {expandedSections.providers ? 
            <ChevronUpIcon className="h-4 w-4 text-gray-500" /> : 
            <ChevronDownIcon className="h-4 w-4 text-gray-500" />
          }
        </button>
        
        {expandedSections.providers && (
          <div className="space-y-3">
            <label className="flex items-center">
              <input
                type="radio"
                name="providerType"
                value="all"
                checked={filters.providerType === 'all' || !filters.providerType}
                onChange={(e) => handleFilterChange('providerType', e.target.value)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">All Providers</span>
            </label>

            <label className="flex items-center">
              <input
                type="radio"
                name="providerType"
                value="physician"
                checked={filters.providerType === 'physician'}
                onChange={(e) => handleFilterChange('providerType', e.target.value)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Physicians Only</span>
            </label>

            <label className="flex items-center">
              <input
                type="radio"
                name="providerType"
                value="nurse"
                checked={filters.providerType === 'nurse'}
                onChange={(e) => handleFilterChange('providerType', e.target.value)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Nurse Practitioners</span>
            </label>
          </div>
        )}
      </div>

      {/* Languages */}
      <div className="mb-6">
        <button
          onClick={() => toggleSection('languages')}
          className="flex items-center justify-between w-full text-left mb-3"
        >
          <h3 className="text-sm font-semibold text-gray-900">Languages</h3>
          {expandedSections.languages ? 
            <ChevronUpIcon className="h-4 w-4 text-gray-500" /> : 
            <ChevronDownIcon className="h-4 w-4 text-gray-500" />
          }
        </button>
        
        {expandedSections.languages && (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {languages.map(language => (
              <label key={language} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.languages?.includes(language) || false}
                  onChange={(e) => {
                    const newLanguages = e.target.checked
                      ? [...(filters.languages || []), language]
                      : (filters.languages || []).filter(l => l !== language);
                    handleFilterChange('languages', newLanguages);
                  }}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">{language}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Specialties */}
      <div className="mb-6">
        <button
          onClick={() => toggleSection('specialties')}
          className="flex items-center justify-between w-full text-left mb-3"
        >
          <h3 className="text-sm font-semibold text-gray-900">Specialties</h3>
          {expandedSections.specialties ? 
            <ChevronUpIcon className="h-4 w-4 text-gray-500" /> : 
            <ChevronDownIcon className="h-4 w-4 text-gray-500" />
          }
        </button>
        
        {expandedSections.specialties && (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {specialties.map(specialty => (
              <label key={specialty} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.specialties?.includes(specialty) || false}
                  onChange={(e) => {
                    const newSpecialties = e.target.checked
                      ? [...(filters.specialties || []), specialty]
                      : (filters.specialties || []).filter(s => s !== specialty);
                    handleFilterChange('specialties', newSpecialties);
                  }}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">{specialty}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Clear Filters */}
      <button
        onClick={() => onChange({
          radius: 10,
          acceptingNewPatients: false,
          virtualAppointments: false,
          walkInAvailable: false,
          wheelchairAccess: false,
          openAfterHours: false,
          languages: [],
          specialties: [],
          providerType: 'all'
        })}
        className="w-full py-2 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Clear All Filters
      </button>
    </div>
  );
}