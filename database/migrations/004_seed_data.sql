-- Migration: 004_seed_data.sql
-- Description: Seed initial data

BEGIN;

-- Insert default services
INSERT INTO services (name, category) VALUES
    ('Family Medicine', 'Primary Care'),
    ('Walk-in Clinic', 'Access'),
    ('Virtual Appointments', 'Access'),
    ('Pediatrics', 'Specialty'),
    ('Internal Medicine', 'Specialty'),
    ('Mental Health Services', 'Specialty'),
    ('Women''s Health', 'Specialty'),
    ('Chronic Disease Management', 'Care'),
    ('Vaccinations & Immunizations', 'Prevention'),
    ('Travel Medicine', 'Prevention'),
    ('Minor Procedures', 'Treatment'),
    ('Blood Tests', 'Diagnostics'),
    ('X-Ray Services', 'Diagnostics'),
    ('Ultrasound', 'Diagnostics'),
    ('Prenatal Care', 'Specialty'),
    ('Geriatric Care', 'Specialty'),
    ('Sports Medicine', 'Specialty'),
    ('Dermatology', 'Specialty'),
    ('Allergy Testing', 'Diagnostics'),
    ('Diabetes Management', 'Care')
ON CONFLICT (name) DO NOTHING;

-- Insert sample clinic for testing (optional)
INSERT INTO clinics (
    name,
    address,
    city,
    province,
    postal_code,
    lat,
    lng,
    phone,
    email,
    website,
    accepts_new_patients,
    has_wheelchair_access,
    offers_virtual,
    walk_in_available,
    hours
) VALUES (
    'Sample Medical Clinic',
    '123 Main Street',
    'Calgary',
    'AB',
    'T2P 1A1',
    51.0447,
    -114.0719,
    '403-555-0100',
    'info@sampleclinic.ca',
    'https://sampleclinic.ca',
    true,
    true,
    true,
    true,
    '{
        "monday": {"open": "08:00", "close": "17:00"},
        "tuesday": {"open": "08:00", "close": "17:00"},
        "wednesday": {"open": "08:00", "close": "17:00"},
        "thursday": {"open": "08:00", "close": "20:00"},
        "friday": {"open": "08:00", "close": "17:00"},
        "saturday": {"open": "09:00", "close": "14:00"},
        "sunday": {"closed": true}
    }'::jsonb
) ON CONFLICT DO NOTHING;

COMMIT;