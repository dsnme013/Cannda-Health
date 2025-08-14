-- Migration: 003_add_triggers.sql
-- Description: Add database triggers and functions

BEGIN;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to tables
CREATE TRIGGER update_clinics_updated_at 
    BEFORE UPDATE ON clinics
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_physicians_updated_at 
    BEFORE UPDATE ON physicians
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at 
    BEFORE UPDATE ON appointments
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at 
    BEFORE UPDATE ON reviews
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Function to update clinic location from lat/lng
CREATE OR REPLACE FUNCTION update_clinic_location()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
        NEW.location = ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for clinic location
CREATE TRIGGER update_clinic_location_trigger
    BEFORE INSERT OR UPDATE OF lat, lng ON clinics
    FOR EACH ROW 
    EXECUTE FUNCTION update_clinic_location();

-- Function to update search vector
CREATE OR REPLACE FUNCTION update_clinic_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector = 
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.city, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.address, '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(NEW.pcn_name, '')), 'D');
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for search vector
CREATE TRIGGER update_clinic_search_vector_trigger
    BEFORE INSERT OR UPDATE OF name, city, address, pcn_name ON clinics
    FOR EACH ROW 
    EXECUTE FUNCTION update_clinic_search_vector();

-- Function to update clinic rating from reviews
CREATE OR REPLACE FUNCTION update_clinic_rating()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE clinics
    SET 
        rating = (
            SELECT AVG(rating)::DECIMAL(2,1) 
            FROM reviews 
            WHERE clinic_id = COALESCE(NEW.clinic_id, OLD.clinic_id)
        ),
        review_count = (
            SELECT COUNT(*) 
            FROM reviews 
            WHERE clinic_id = COALESCE(NEW.clinic_id, OLD.clinic_id)
        )
    WHERE id = COALESCE(NEW.clinic_id, OLD.clinic_id);
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for clinic rating
CREATE TRIGGER update_clinic_rating_trigger
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW 
    EXECUTE FUNCTION update_clinic_rating();

-- Function to update physician rating from reviews
CREATE OR REPLACE FUNCTION update_physician_rating()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.physician_id IS NOT NULL OR OLD.physician_id IS NOT NULL THEN
        UPDATE physicians
        SET 
            rating = (
                SELECT AVG(rating)::DECIMAL(2,1) 
                FROM reviews 
                WHERE physician_id = COALESCE(NEW.physician_id, OLD.physician_id)
            ),
            review_count = (
                SELECT COUNT(*) 
                FROM reviews 
                WHERE physician_id = COALESCE(NEW.physician_id, OLD.physician_id)
            )
        WHERE id = COALESCE(NEW.physician_id, OLD.physician_id);
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for physician rating
CREATE TRIGGER update_physician_rating_trigger
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW 
    EXECUTE FUNCTION update_physician_rating();

-- Function to prevent double booking
CREATE OR REPLACE FUNCTION prevent_double_booking()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM appointments
        WHERE clinic_id = NEW.clinic_id
        AND physician_id = NEW.physician_id
        AND appointment_date = NEW.appointment_date
        AND appointment_time = NEW.appointment_time
        AND status NOT IN ('cancelled')
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
        RAISE EXCEPTION 'Time slot already booked';
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for double booking prevention
CREATE TRIGGER prevent_double_booking_trigger
    BEFORE INSERT OR UPDATE ON appointments
    FOR EACH ROW 
    EXECUTE FUNCTION prevent_double_booking();

COMMIT;