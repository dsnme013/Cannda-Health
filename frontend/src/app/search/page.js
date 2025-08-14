'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import SearchInterface from '@/components/SearchInterface';

function SearchContent() {
  const searchParams = useSearchParams();
  
  const initialLocation = searchParams.get('lat') && searchParams.get('lng') ? {
    lat: parseFloat(searchParams.get('lat')),
    lng: parseFloat(searchParams.get('lng')),
    name: searchParams.get('location') || 'Current Location'
  } : null;

  const initialFilters = {
    virtualAppointments: searchParams.get('virtual') === 'true',
    walkInAvailable: searchParams.get('walkin') === 'true',
    acceptingNewPatients: searchParams.get('accepting') === 'true'
  };

  return (
    <SearchInterface 
      initialLocation={initialLocation}
      initialFilters={initialFilters}
    />
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}