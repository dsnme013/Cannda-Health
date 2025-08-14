'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, addDays, isSameDay, isAfter } from 'date-fns';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CalendarIcon, ClockIcon, UserIcon, VideoCameraIcon } from '@heroicons/react/24/outline';

const appointmentSchema = z.object({
  patientName: z.string().min(2, 'Name is required'),
  patientEmail: z.string().email('Valid email is required'),
  patientPhone: z.string().regex(/^[\d\s\-\+\(\)]+$/, 'Valid phone number is required'),
  patientHealthNumber: z.string().optional(),
  patientDateOfBirth: z.string().optional(),
  appointmentType: z.enum(['in-person', 'virtual', 'walk-in']),
  reason: z.string().min(10, 'Please describe your reason for visit'),
});

export default function AppointmentBooking({ clinicId, clinicInfo }) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingStep, setBookingStep] = useState(1); // 1: Date/Time, 2: Patient Info, 3: Confirmation

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(appointmentSchema)
  });

  const appointmentType = watch('appointmentType', 'in-person');

  // Generate next 30 days for date selection
  const availableDates = Array.from({ length: 30 }, (_, i) => addDays(new Date(), i));

  // Fetch available time slots when date changes
  useEffect(() => {
    if (selectedDate) {
      fetchAvailableSlots();
    }
  }, [selectedDate, appointmentType]);

  const fetchAvailableSlots = async () => {
    setLoadingSlots(true);
    try {
      const response = await api.get('/appointments/slots', {
        params: {
          clinicId,
          date: format(selectedDate, 'yyyy-MM-dd'),
          type: appointmentType
        }
      });
      setAvailableSlots(response.data);
    } catch (error) {
      toast.error('Failed to load available times');
      console.error(error);
    } finally {
      setLoadingSlots(false);
    }
  };

  const onSubmit = async (data) => {
    if (!selectedDate || !selectedTime) {
      toast.error('Please select a date and time');
      return;
    }

    try {
      const appointmentData = {
        clinicId,
        patientInfo: {
          name: data.patientName,
          email: data.patientEmail,
          phone: data.patientPhone,
          healthNumber: data.patientHealthNumber,
          dateOfBirth: data.patientDateOfBirth
        },
        appointmentDate: format(selectedDate, 'yyyy-MM-dd'),
        appointmentTime: selectedTime,
        appointmentType: data.appointmentType,
        reason: data.reason
      };

      const response = await api.post('/appointments', appointmentData);
      
      if (response.data.success) {
        setBookingStep(3);
        toast.success('Appointment booked successfully!');
      }
    } catch (error) {
      if (error.response?.status === 409) {
        toast.error('This time slot is no longer available');
        fetchAvailableSlots();
      } else {
        toast.error('Failed to book appointment. Please try again.');
      }
      console.error(error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className={`flex items-center ${bookingStep >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              bookingStep >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              1
            </div>
            <span className="ml-2 font-medium">Select Date & Time</span>
          </div>
          
          <div className={`flex-1 h-1 mx-4 ${bookingStep >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`} />
          
          <div className={`flex items-center ${bookingStep >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              bookingStep >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              2
            </div>
            <span className="ml-2 font-medium">Patient Information</span>
          </div>
          
          <div className={`flex-1 h-1 mx-4 ${bookingStep >= 3 ? 'bg-primary-600' : 'bg-gray-200'}`} />
          
          <div className={`flex items-center ${bookingStep >= 3 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              bookingStep >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              3
            </div>
            <span className="ml-2 font-medium">Confirmation</span>
          </div>
        </div>
      </div>

      {/* Step 1: Date & Time Selection */}
      {bookingStep === 1 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-6">Select Appointment Date & Time</h2>
          
          {/* Appointment Type */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Appointment Type
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="relative">
                <input
                  type="radio"
                  {...register('appointmentType')}
                  value="in-person"
                  className="sr-only peer"
                />
                <div className="p-4 border rounded-lg cursor-pointer peer-checked:border-primary-600 peer-checked:bg-primary-50">
                  <UserIcon className="h-6 w-6 mx-auto mb-2 text-gray-600 peer-checked:text-primary-600" />
                  <p className="text-center text-sm">In-Person</p>
                </div>
              </label>
              
              <label className="relative">
                <input
                  type="radio"
                  {...register('appointmentType')}
                  value="virtual"
                  className="sr-only peer"
                  disabled={!clinicInfo?.offers_virtual}
                />
                <div className={`p-4 border rounded-lg cursor-pointer peer-checked:border-primary-600 peer-checked:bg-primary-50 ${
                  !clinicInfo?.offers_virtual ? 'opacity-50 cursor-not-allowed' : ''
                }`}>
                  <VideoCameraIcon className="h-6 w-6 mx-auto mb-2 text-gray-600 peer-checked:text-primary-600" />
                  <p className="text-center text-sm">Virtual</p>
                </div>
              </label>
              
              <label className="relative">
                <input
                  type="radio"
                  {...register('appointmentType')}
                  value="walk-in"
                  className="sr-only peer"
                  disabled={!clinicInfo?.walk_in_available}
                />
                <div className={`p-4 border rounded-lg cursor-pointer peer-checked:border-primary-600 peer-checked:bg-primary-50 ${
                  !clinicInfo?.walk_in_available ? 'opacity-50 cursor-not-allowed' : ''
                }`}>
                  <ClockIcon className="h-6 w-6 mx-auto mb-2 text-gray-600 peer-checked:text-primary-600" />
                  <p className="text-center text-sm">Walk-in</p>
                </div>
              </label>
            </div>
          </div>

          {/* Date Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Date
            </label>
            <div className="grid grid-cols-7 gap-2">
              {availableDates.map((date) => (
                <button
                  key={date.toISOString()}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  className={`p-2 text-center rounded-lg border ${
                    isSameDay(date, selectedDate || new Date(''))
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white hover:bg-gray-50 border-gray-300'
                  }`}
                >
                  <div className="text-xs">{format(date, 'EEE')}</div>
                  <div className="font-semibold">{format(date, 'd')}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Time Selection */}
          {selectedDate && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Time
              </label>
              {loadingSlots ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : availableSlots.length > 0 ? (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedTime(slot.time)}
                      className={`p-2 text-center rounded-lg border ${
                        selectedTime === slot.time
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white hover:bg-gray-50 border-gray-300'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No available times for this date</p>
              )}
            </div>
          )}

          {/* Continue Button */}
          <button
            type="button"
            onClick={() => setBookingStep(2)}
            disabled={!selectedDate || !selectedTime}
            className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Continue to Patient Information
          </button>
        </div>
      )}

      {/* Step 2: Patient Information */}
      {bookingStep === 2 && (
        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-6">Patient Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                {...register('patientName')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              {errors.patientName && (
                <p className="text-red-500 text-xs mt-1">{errors.patientName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                {...register('patientEmail')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              {errors.patientEmail && (
                <p className="text-red-500 text-xs mt-1">{errors.patientEmail.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                {...register('patientPhone')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              {errors.patientPhone && (
                <p className="text-red-500 text-xs mt-1">{errors.patientPhone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Health Card Number
              </label>
              <input
                type="text"
                {...register('patientHealthNumber')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                {...register('patientDateOfBirth')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for Visit *
            </label>
            <textarea
              {...register('reason')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Please describe your symptoms or reason for the appointment..."
            />
            {errors.reason && (
              <p className="text-red-500 text-xs mt-1">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setBookingStep(1)}
              className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Confirmation */}
      {bookingStep === 3 && (
        <div className="bg-white rounded-lg shadow-md p-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircleIcon className="h-10 w-10 text-green-600" />
          </div>
          
          <h2 className="text-2xl font-bold mb-2">Appointment Confirmed!</h2>
          <p className="text-gray-600 mb-6">
            Your appointment has been successfully booked. A confirmation email has been sent to your email address.
          </p>

          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold mb-2">Appointment Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Date:</span>
                <span className="font-medium">{selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Time:</span>
                <span className="font-medium">{selectedTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-medium capitalize">{appointmentType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Clinic:</span>
                <span className="font-medium">{clinicInfo?.name}</span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-blue-900 mb-1">Important Reminders</h4>
            <ul className="text-sm text-blue-800 text-left space-y-1">
              <li>• Please arrive 15 minutes early for check-in</li>
              <li>• Bring your health card and photo ID</li>
              <li>• Wear a mask if you have any symptoms</li>
              <li>• Call the clinic if you need to cancel or reschedule</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => window.location.href = '/'}
              className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Back to Home
            </button>
            <button
              onClick={() => window.location.href = '/appointments'}
              className="flex-1 bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 transition-colors"
            >
              View My Appointments
            </button>
          </div>
        </div>
      )}
    </div>
  );
}