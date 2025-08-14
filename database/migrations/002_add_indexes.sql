-- Migration: 002_add_indexes.sql
-- Description: Add performance indexes

BEGIN;

-- Spatial indexes
CREATE INDEX IF NOT EXISTS idx_clinics_location 
    ON clinics USING GIST(location);

-- B-tree indexes for common queries
CREATE INDEX IF NOT EXISTS idx_clinics_city 
    ON clinics(city);

CREATE INDEX IF NOT EXISTS idx_clinics_postal_code 
    ON clinics(postal_code);

CREATE INDEX IF NOT EXISTS idx_clinics_accepts_new 
    ON clinics(accepts_new_patients) 
    WHERE accepts_new_patients = true;

CREATE INDEX IF NOT EXISTS idx_clinics_walk_in 
    ON clinics(walk_in_available) 
    WHERE walk_in_available = true;

CREATE INDEX IF NOT EXISTS idx_clinics_virtual 
    ON clinics(offers_virtual) 
    WHERE offers_virtual = true;

-- Full-text search indexes
CREATE INDEX IF NOT EXISTS idx_clinics_search 
    ON clinics USING GIN(search_vector);

CREATE INDEX IF NOT EXISTS idx_clinics_name_trgm 
    ON clinics USING GIN(name gin_trgm_ops);

-- JSONB indexes
CREATE INDEX IF NOT EXISTS idx_clinics_hours 
    ON clinics USING GIN(hours);

-- Physician indexes
CREATE INDEX IF NOT EXISTS idx_physicians_clinic 
    ON physicians(clinic_id);

CREATE INDEX IF NOT EXISTS idx_physicians_languages 
    ON physicians USING GIN(languages);

CREATE INDEX IF NOT EXISTS idx_physicians_specialties 
    ON physicians USING GIN(specialties);

CREATE INDEX IF NOT EXISTS idx_physicians_accepts_new 
    ON physicians(accepts_new_patients) 
    WHERE accepts_new_patients = true;

-- Appointment indexes
CREATE INDEX IF NOT EXISTS idx_appointments_date 
    ON appointments(appointment_date);

CREATE INDEX IF NOT EXISTS idx_appointments_clinic 
    ON appointments(clinic_id);

CREATE INDEX IF NOT EXISTS idx_appointments_physician 
    ON appointments(physician_id);

CREATE INDEX IF NOT EXISTS idx_appointments_status 
    ON appointments(status);

CREATE INDEX IF NOT EXISTS idx_appointments_confirmation 
    ON appointments(confirmation_code);

CREATE INDEX IF NOT EXISTS idx_appointments_patient_email 
    ON appointments(patient_email);

-- Review indexes
CREATE INDEX IF NOT EXISTS idx_reviews_clinic 
    ON reviews(clinic_id);

CREATE INDEX IF NOT EXISTS idx_reviews_physician 
    ON reviews(physician_id);

CREATE INDEX IF NOT EXISTS idx_reviews_rating 
    ON reviews(rating);

-- Search history indexes
CREATE INDEX IF NOT EXISTS idx_search_history_session 
    ON search_history(session_id);

CREATE INDEX IF NOT EXISTS idx_search_history_created 
    ON search_history(created_at DESC);

-- Analytics indexes
CREATE INDEX IF NOT EXISTS idx_analytics_event_type 
    ON analytics_events(event_type);

CREATE INDEX IF NOT EXISTS idx_analytics_session 
    ON analytics_events(session_id);

CREATE INDEX IF NOT EXISTS idx_analytics_created 
    ON analytics_events(created_at DESC);

-- Sync history indexes
CREATE INDEX IF NOT EXISTS idx_sync_history_status 
    ON sync_history(status);

CREATE INDEX IF NOT EXISTS idx_sync_history_created 
    ON sync_history(created_at DESC);

COMMIT;