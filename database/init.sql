-- Enable PostGIS extension for spatial queries
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE appointment_type AS ENUM ('walk-in', 'virtual', 'in-person');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');

-- Clinics table
CREATE TABLE clinics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id VARCHAR(100) UNIQUE, -- Alberta API ID
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500),
    city VARCHAR(100),
    province VARCHAR(50) DEFAULT 'AB',
    postal_code VARCHAR(10),
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),
    phone VARCHAR(20),
    fax VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    
    -- Features
    accepts_new_patients BOOLEAN DEFAULT false,
    has_wheelchair_access BOOLEAN DEFAULT false,
    offers_virtual BOOLEAN DEFAULT false,
    walk_in_available BOOLEAN DEFAULT false,
    
    -- Hours stored as JSONB
    hours JSONB DEFAULT '{}',
    
    -- PCN (Primary Care Network)
    pcn_id UUID,
    pcn_name VARCHAR(255),
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Spatial index for location queries
    location GEOGRAPHY(POINT, 4326),
    
    -- Full-text search
    search_vector tsvector
);

-- Physicians table
CREATE TABLE physicians (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id VARCHAR(100) UNIQUE,
    clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
    
    -- Basic info
    name VARCHAR(255) NOT NULL,
    designation VARCHAR(50), -- MD, NP, etc.
    is_nurse_practitioner BOOLEAN DEFAULT false,
    gender VARCHAR(20),
    
    -- Features
    accepts_new_patients BOOLEAN DEFAULT false,
    
    -- Arrays for multiple values
    languages TEXT[] DEFAULT '{}',
    specialties TEXT[] DEFAULT '{}',
    
    -- Contact
    phone VARCHAR(20),
    email VARCHAR(255),
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Services table
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    category VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Junction table for clinic services
CREATE TABLE clinic_services (
    clinic_id UUID REFERENCES clinics(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    PRIMARY KEY (clinic_id, service_id)
);

-- Appointments table
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID REFERENCES clinics(id),
    physician_id UUID REFERENCES physicians(id),
    
    -- Patient information
    patient_name VARCHAR(255) NOT NULL,
    patient_email VARCHAR(255) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    patient_health_number VARCHAR(50),
    patient_date_of_birth DATE,
    
    -- Appointment details
    appointment_type appointment_type NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    duration_minutes INTEGER DEFAULT 15,
    
    -- Status tracking
    status appointment_status DEFAULT 'pending',
    confirmation_code VARCHAR(10) UNIQUE,
    
    -- Additional info
    reason_for_visit TEXT,
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    cancelled_at TIMESTAMP
);

-- Search history for analytics
CREATE TABLE search_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id VARCHAR(100),
    search_query JSONB,
    results_count INTEGER,
    selected_result UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_clinics_location ON clinics USING GIST(location);
CREATE INDEX idx_clinics_city ON clinics(city);
CREATE INDEX idx_clinics_accepts_new ON clinics(accepts_new_patients);
CREATE INDEX idx_clinics_search ON clinics USING GIN(search_vector);
CREATE INDEX idx_clinics_hours ON clinics USING GIN(hours);

CREATE INDEX idx_physicians_clinic ON physicians(clinic_id);
CREATE INDEX idx_physicians_languages ON physicians USING GIN(languages);
CREATE INDEX idx_physicians_specialties ON physicians USING GIN(specialties);

CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_clinic ON appointments(clinic_id);
CREATE INDEX idx_appointments_status ON appointments(status);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_clinics_updated_at BEFORE UPDATE ON clinics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_physicians_updated_at BEFORE UPDATE ON physicians
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for location geography
CREATE OR REPLACE FUNCTION update_clinic_location()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
        NEW.location = ST_MakePoint(NEW.lng, NEW.lat)::geography;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_clinic_location_trigger
    BEFORE INSERT OR UPDATE ON clinics
    FOR EACH ROW EXECUTE FUNCTION update_clinic_location();

-- Create trigger for search vector
CREATE OR REPLACE FUNCTION update_clinic_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector = 
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.city, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.address, '')), 'C');
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_clinic_search_vector_trigger
    BEFORE INSERT OR UPDATE ON clinics
    FOR EACH ROW EXECUTE FUNCTION update_clinic_search_vector();

-- Sample data for testing
INSERT INTO services (name, category) VALUES
    ('Walk-in Clinic', 'Access'),
    ('Virtual Appointments', 'Access'),
    ('Family Medicine', 'Specialty'),
    ('Pediatrics', 'Specialty'),
    ('Mental Health', 'Specialty'),
    ('Women''s Health', 'Specialty'),
    ('Chronic Disease Management', 'Care'),
    ('Vaccinations', 'Prevention'),
    ('Travel Medicine', 'Specialty'),
    ('Minor Procedures', 'Treatment');

-- Function to find clinics within radius
CREATE OR REPLACE FUNCTION find_clinics_within_radius(
    user_lat DECIMAL,
    user_lng DECIMAL,
    radius_km INTEGER
)
RETURNS TABLE (
    clinic_id UUID,
    clinic_name VARCHAR,
    distance_km DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        ST_Distance(
            c.location,
            ST_MakePoint(user_lng, user_lat)::geography
        ) / 1000 AS distance_km
    FROM clinics c
    WHERE ST_DWithin(
        c.location,
        ST_MakePoint(user_lng, user_lat)::geography,
        radius_km * 1000
    )
    ORDER BY distance_km;
END;
$$ LANGUAGE plpgsql;