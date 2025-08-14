'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import AppointmentBooking from '@/components/AppointmentBooking';
import api from '@/lib/api';

function AppointmentContent() {
  const searchParams = useSearchParams();
  const clinicId = searchParams.get('clinic');
  const [clinicInfo, setClinicInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (clinicId) {
      fetchClinicInfo();
    } else {
      setLoading(false);
    }
  }, [clinicId]);

  const fetchClinicInfo = async () => {
    try {
      const response = await api.get(`/clinics/${clinicId}`);
      setClinicInfo(response.data);
    } catch (error) {
      console.error('Error fetching clinic:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!clinicId || !clinicInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Clinic Selected</h2>
          <p className="text-gray-600 mb-4">Please select a clinic first to book an appointment.</p>
          <a href="/search" className="text-primary-600 hover:text-primary-700">
            Find a Clinic
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clinic Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Book Appointment</h1>
          <div className="text-gray-600">
            <p className="font-semibold">{clinicInfo.name}</p>
            <p>{clinicInfo.address}, {clinicInfo.city}, {clinicInfo.province}</p>
            <p className="mt-2">Phone: {clinicInfo.phone}</p>
          </div>
        </div>

        {/* Booking Component */}
        <AppointmentBooking clinicId={clinicId} clinicInfo={clinicInfo} />
      </div>
    </div>
  );
}

export default function AppointmentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    }>
      <AppointmentContent />
    </Suspense>
  );
}