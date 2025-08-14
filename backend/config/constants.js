export const CONSTANTS = {
  // API Limits
  API: {
    MAX_PAGE_SIZE: 100,
    DEFAULT_PAGE_SIZE: 20,
    RATE_LIMIT_WINDOW: 60 * 1000, // 1 minute
    RATE_LIMIT_MAX_REQUESTS: 100,
  },

  // Search
  SEARCH: {
    DEFAULT_RADIUS_KM: 10,
    MAX_RADIUS_KM: 100,
    MIN_QUERY_LENGTH: 2,
    CACHE_TTL: 300, // 5 minutes
  },

  // Appointments
  APPOINTMENTS: {
    DEFAULT_DURATION_MINUTES: 15,
    MAX_DURATION_MINUTES: 60,
    MAX_ADVANCE_BOOKING_DAYS: 90,
    REMINDER_HOURS_BEFORE: 24,
    CANCELLATION_HOURS_LIMIT: 24,
  },

  // Sync
  SYNC: {
    BATCH_SIZE: 100,
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY_MS: 1000,
    RATE_LIMIT_DELAY_MS: 500,
  },

  // Cache Keys
  CACHE_KEYS: {
    LOCATION_PREFIX: 'location:',
    SEARCH_PREFIX: 'search:',
    CLINIC_PREFIX: 'clinic:',
    APPOINTMENT_PREFIX: 'appointment:',
    SYNC_PREFIX: 'sync:',
  },

  // Error Messages
  ERRORS: {
    CLINIC_NOT_FOUND: 'Clinic not found',
    APPOINTMENT_NOT_AVAILABLE: 'Selected time slot is not available',
    INVALID_LOCATION: 'Invalid location coordinates',
    SYNC_IN_PROGRESS: 'Data sync already in progress',
    UNAUTHORIZED: 'Unauthorized access',
    VALIDATION_FAILED: 'Validation failed',
  },

  // Success Messages
  SUCCESS: {
    APPOINTMENT_BOOKED: 'Appointment booked successfully',
    APPOINTMENT_CANCELLED: 'Appointment cancelled successfully',
    SYNC_COMPLETED: 'Data sync completed successfully',
  },

  // Regular Expressions
  REGEX: {
    PHONE: /^[\d\s\-\+\(\)]+$/,
    POSTAL_CODE: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    HEALTH_NUMBER: /^\d{9,10}$/,
  },

  // Time Zones
  TIMEZONE: 'America/Edmonton',

  // Languages
  SUPPORTED_LANGUAGES: [
    'English',
    'French',
    'Spanish',
    'Mandarin',
    'Cantonese',
    'Punjabi',
    'Hindi',
    'Arabic',
    'Tagalog',
    'Vietnamese',
    'German',
    'Italian',
    'Portuguese',
    'Russian',
    'Japanese',
    'Korean',
  ],

  // Specialties
  MEDICAL_SPECIALTIES: [
    'Family Medicine',
    'Internal Medicine',
    'Pediatrics',
    'Obstetrics & Gynecology',
    'Psychiatry',
    'Emergency Medicine',
    'Anesthesiology',
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'Gastroenterology',
    'Geriatrics',
    'Hematology',
    'Infectious Disease',
    'Nephrology',
    'Neurology',
    'Oncology',
    'Ophthalmology',
    'Orthopedics',
    'Otolaryngology',
    'Pathology',
    'Physical Medicine',
    'Pulmonology',
    'Radiology',
    'Rheumatology',
    'Surgery',
    'Urology',
  ],
};

export default CONSTANTS;