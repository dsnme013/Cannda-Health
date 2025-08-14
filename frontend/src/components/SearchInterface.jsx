'use client';

import { useState, useEffect } from 'react';
import LocationSearch from './LocationSearch';
import FilterPanel from './FilterPanel';
import ClinicCard from './ClinicCard';
import Map from './Map';
import { useSearch } from '@/hooks/useSearch';
import { Bars3Icon, MapIcon, ListBulletIcon } from '@heroicons/react/24/outline';

export default function SearchInterface({ initialLocation, initialFilters }) {
  const [view, setView] = useState('split'); // 'map', 'list', 'split'
  const [showFilters, setShowFilters] = useState(true);
  const [location, setLocation] = useState(initialLocation);
  const [filters, setFilters] = useState({
    radius: 10,
    acceptingNewPatients: false,
    virtualAppointments: false,
    walkInAvailable: false,
    wheelchairAccess: false,
    openAfterHours: false,
    languages: [],
    specialties: [],
    ...initialFilters
  });

  const { data: results, isLoading, error, refetch } = useSearch(location, filters);

  useEffect(() => {
    if (location?.lat && location?.lng) {
      refetch();
    }
  }, [location, filters]);

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>

        <div className="flex-1 max-w-2xl mx-4">
          <LocationSearch
            value={location}
            onChange={setLocation}
            compact
          />
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => setView('map')}
            className={`p-2 rounded-lg ${view === 'map' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
          >
            <MapIcon className="h-5 w-5" />
          </button>
          <button
            onClick={() => setView('list')}
            className={`p-2 rounded-lg ${view === 'list' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
          >
            <ListBulletIcon className="h-5 w-5" />
          </button>
          <button
            onClick={() => setView('split')}
            className={`hidden lg:block p-2 rounded-lg ${view === 'split' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
          >
            Split
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Filters Sidebar */}
        <div className={`${showFilters ? 'w-80' : 'w-0'} transition-all duration-300 bg-white border-r overflow-y-auto`}>
          {showFilters && (
            <FilterPanel
              filters={filters}
              onChange={setFilters}
              resultCount={results?.length || 0}
            />
          )}
        </div>

        {/* Results Area */}
        <div className="flex-1 flex">
          {/* List View */}
          {(view === 'list' || view === 'split') && (
            <div className={`${view === 'split' ? 'w-1/2' : 'w-full'} bg-gray-50 overflow-y-auto`}>
              <div className="p-4">
                {isLoading && (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="mt-2 text-gray-600">Searching...</p>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-red-600">Error loading results. Please try again.</p>
                  </div>
                )}

                {results && results.length > 0 && (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Found {results.length} providers within {filters.radius}km
                    </p>
                    {results.map((clinic) => (
                      <ClinicCard key={clinic.id} clinic={clinic} />
                    ))}
                  </div>
                )}

                {results && results.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-600">No providers found matching your criteria.</p>
                    <p className="text-sm text-gray-500 mt-2">Try adjusting your filters or increasing the search radius.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Map View */}
          {(view === 'map' || view === 'split') && (
            <div className={`${view === 'split' ? 'w-1/2' : 'w-full'} relative`}>
              <Map
                center={location}
                results={results || []}
                radius={filters.radius}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}