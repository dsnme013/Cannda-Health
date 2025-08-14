'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import Map from '@/components/Map';
import AppointmentBooking from '@/components/AppointmentBooking';
import {
  MapPinIcon,
  PhoneIcon,
  GlobeAltIcon,
  ClockIcon,
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarIcon,
  StarIcon
} from '@heroicons/react/24/outline';

export default function ClinicDetailsPage() {
  const params = useParams();
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showBooking, setShowBooking] = useState(false);

  useEffect(() => {
    fetchClinicDetails();
  }, [params.id]);

  const fetchClinicDetails = async () => {
    try {
      const response = await api.get(`/clinics/${params.id}`);
      setClinic(response.data);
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

  if (!clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Clinic Not Found</h2>
          <p className="text-gray-600 mb-4">The clinic you're looking for doesn't exist.</p>
          <Link href="/search" className="text-primary-600 hover:text-primary-700">
            Back to Search
          </Link>
        </div>
      </div>
    );
  }

  const getClinicStatus = () => {
    const now = new Date();
    const day = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const hours = clinic.hours?.[day];
    
    if (!hours || hours.closed) {
      return { isOpen: false, text: 'Closed', nextOpen: getNextOpenTime() };
    }

    const currentTime = now.toTimeString().slice(0, 5);
    if (currentTime >= hours.open && currentTime <= hours.close) {
      return { isOpen: true, text: `Open until ${hours.close}` };
    }

    return { isOpen: false, text: 'Closed', nextOpen: getNextOpenTime() };
  };

  const getNextOpenTime = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = new Date().getDay();
    
    for (let i = 1; i <= 7; i++) {
      const nextDay = days[(today + i) % 7];
      const hours = clinic.hours?.[nextDay];
      if (hours && !hours.closed) {
        return `Opens ${i === 1 ? 'tomorrow' : days[(today + i) % 7]} at ${hours.open}`;
      }
    }
    return 'Temporarily closed';
  };

  const status = getClinicStatus();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{clinic.name}</h1>
              <div className="flex items-center mt-2 text-gray-600">
                <MapPinIcon className="h-5 w-5 mr-2" />
                <span>{clinic.address}, {clinic.city}, {clinic.province} {clinic.postal_code}</span>
              </div>
              {clinic.pcn_name && (
                <p className="mt-1 text-sm text-gray-500">
                  Primary Care Network: {clinic.pcn_name}
                </p>
              )}
            </div>
            
            <div className="text-right">
              <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                status.isOpen ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${
                  status.isOpen ? 'bg-green-600' : 'bg-red-600'
                }`} />
                {status.text}
              </div>
              {!status.isOpen && status.nextOpen && (
                <p className="text-sm text-gray-500 mt-1">{status.nextOpen}</p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setShowBooking(true)}
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              Book Appointment
            </button>
            
              href={`tel:${clinic.phone}`}
              className="bg-white text-primary-600 border border-primary-600 px-6 py-2 rounded-lg hover:bg-primary-50 transition-colors"
            >
              <PhoneIcon className="h-5 w-5 inline mr-2" />
              Call Clinic
            </a>
            {clinic.website && (
              
                href={clinic.website}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white text-gray-700 border border-gray-300 px-6 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <GlobeAltIcon className="h-5 w-5 inline mr-2" />
                Website
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {['overview', 'providers', 'services', 'hours', 'reviews'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showBooking ? (
          <div>
            <button
              onClick={() => setShowBooking(false)}
              className="mb-4 text-primary-600 hover:text-primary-700"
            >
              ← Back to Clinic Details
            </button>
            <AppointmentBooking clinicId={params.id} clinicInfo={clinic} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Features */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Clinic Features</h2>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center">
                        {clinic.accepts_new_patients ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-600 mr-3" />
                        ) : (
                          <XCircleIcon className="h-5 w-5 text-red-600 mr-3" />
                        )}
                        <span>
                          {clinic.accepts_new_patients ? 'Accepting New Patients' : 'Not Accepting New Patients'}
                        </span>
                      </div>
                      
                      <div className="flex items-center">
                        {clinic.walk_in_available ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-600 mr-3" />
                        ) : (
                          <XCircleIcon className="h-5 w-5 text-red-600 mr-3" />
                        )}
                        <span>
                          {clinic.walk_in_available ? 'Walk-in Available' : 'No Walk-ins'}
                        </span>
                      </div>
                      
                      <div className="flex items-center">
                        {clinic.offers_virtual ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-600 mr-3" />
                        ) : (
                          <XCircleIcon className="h-5 w-5 text-red-600 mr-3" />
                        )}
                        <span>
                          {clinic.offers_virtual ? 'Virtual Appointments' : 'No Virtual Appointments'}
                        </span>
                      </div>
                      
                      <div className="flex items-center">
                        {clinic.has_wheelchair_access ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-600 mr-3" />
                        ) : (
                          <XCircleIcon className="h-5 w-5 text-red-600 mr-3" />
                        )}
                        <span>
                          {clinic.has_wheelchair_access ? 'Wheelchair Accessible' : 'Limited Accessibility'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Map */}
                  <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">Location</h2>
                    <div className="h-64 rounded-lg overflow-hidden">
                      <Map
                        center={{ lat: clinic.lat, lng: clinic.lng }}
                        results={[clinic]}
                        radius={0}
                      />
                    </div>
                    <div className="mt-4">
                      
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                          `${clinic.address}, ${clinic.city}, ${clinic.province}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-700"
                      >
                        Get Directions →
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'providers' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold mb-4">
                    Healthcare Providers ({clinic.physicians?.length || 0})
                  </h2>
                  <div className="space-y-4">
                    {clinic.physicians?.map((provider, index) => (
                      <div key={index} className="border-b pb-4 last:border-b-0">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg">{provider.name}</h3>
                            <p className="text-gray-600">
                              {provider.designation} • {provider.type === 'nurse' ? 'Nurse Practitioner' : 'Physician'}
                            </p>
                            {provider.specialties?.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-2">
                                {provider.specialties.map((specialty, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded"
                                  >
                                    {specialty}
                                  </span>
                                ))}
                              </div>
                            )}
                            {provider.languages?.length > 0 && (
                              <p className="text-sm text-gray-500 mt-2">
                                Languages: {provider.languages.join(', ')}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center">
                            {provider.accepting_new ? (
                              <span className="flex items-center text-green-600">
                                <CheckCircleIcon className="h-5 w-5 mr-1" />
                                Accepting
                              </span>
                            ) : (
                              <span className="flex items-center text-red-600">
                                <XCircleIcon className="h-5 w-5 mr-1" />
                                Not Accepting
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'services' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold mb-4">Available Services</h2>
                  {clinic.services?.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {clinic.services.map((service, index) => (
                        <div key={index} className="flex items-center">
                          <CheckCircleIcon className="h-5 w-5 text-primary-600 mr-2 flex-shrink-0" />
                          <span>{service}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No services information available</p>
                  )}
                </div>
              )}

              {activeTab === 'hours' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold mb-4">Hours of Operation</h2>
                  <div className="space-y-3">
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                      const hours = clinic.hours?.[day];
                      const isToday = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase() === day;
                      
                      return (
                        <div
                          key={day}
                          className={`flex justify-between items-center py-2 ${
                            isToday ? 'bg-primary-50 px-3 rounded' : ''
                          }`}
                        >
                          <span className={`capitalize ${isToday ? 'font-semibold' : ''}`}>
                            {day}
                            {isToday && <span className="ml-2 text-primary-600">(Today)</span>}
                          </span>
                          <span className={hours?.closed ? 'text-gray-500' : ''}>
                            {hours?.closed ? 'Closed' : `${hours?.open || '-'} - ${hours?.close || '-'}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold mb-4">Patient Reviews</h2>
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No reviews yet</p>
                    <button className="text-primary-600 hover:text-primary-700">
                      Be the first to review
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow p-6 sticky top-4">
                <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Phone</p>
                    
                      href={`tel:${clinic.phone}`}
                      className="text-primary-600 hover:text-primary-700 font-medium"
                    >
                      {clinic.phone}
                    </a>
                  </div>

                  {clinic.fax && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Fax</p>
                      <p className="font-medium">{clinic.fax}</p>
                    </div>
                  )}

                  {clinic.email && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Email</p>
                      
                        href={`mailto:${clinic.email}`}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        {clinic.email}
                      </a>
                    </div>
                  )}

                  {clinic.website && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Website</p>
                      
                        href={clinic.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-700"
                      >
                        Visit Website
                      </a>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-500 mb-1">Address</p>
                    <p className="font-medium">
                      {clinic.address}<br />
                      {clinic.city}, {clinic.province}<br />
                      {clinic.postal_code}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <button
                    onClick={() => setShowBooking(true)}
                    className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 transition-colors font-medium"
                  >
                    Book Appointment
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}