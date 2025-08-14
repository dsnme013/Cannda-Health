import crypto from 'crypto';
import { CONSTANTS } from '../config/constants.js';

/**
 * Generate a random confirmation code
 */
export function generateConfirmationCode(length = 6) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
}

/**
 * Generate a session ID
 */
export function generateSessionId() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Validate Canadian postal code
 */
export function validatePostalCode(postalCode) {
  return CONSTANTS.REGEX.POSTAL_CODE.test(postalCode);
}

/**
 * Validate phone number
 */
export function validatePhoneNumber(phone) {
  return CONSTANTS.REGEX.PHONE.test(phone);
}

/**
 * Validate email address
 */
export function validateEmail(email) {
  return CONSTANTS.REGEX.EMAIL.test(email);
}

/**
 * Format phone number for display
 */
export function formatPhoneNumber(phone) {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}

/**
 * Parse time string to minutes
 */
export function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes to time string
 */
export function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Check if a time slot overlaps with existing appointments
 */
export function isTimeSlotAvailable(slot, appointments) {
  const slotStart = timeToMinutes(slot.time);
  const slotEnd = slotStart + slot.duration;

  return !appointments.some(apt => {
    const aptStart = timeToMinutes(apt.appointment_time);
    const aptEnd = aptStart + (apt.duration_minutes || 15);
    
    return (slotStart < aptEnd && slotEnd > aptStart);
  });
}

/**
 * Get day of week from date
 */
export function getDayOfWeek(date) {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return days[new Date(date).getDay()];
}

/**
 * Check if clinic is open
 */
export function isClinicOpen(hours, date = new Date()) {
  const day = getDayOfWeek(date);
  const dayHours = hours[day];
  
  if (!dayHours || dayHours.closed) {
    return false;
  }
  
  const currentTime = date.toTimeString().slice(0, 5);
  return currentTime >= dayHours.open && curren