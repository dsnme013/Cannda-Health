import getDB from '../config/database.js';
import getRedis from '../config/redis.js';
import { calculateDistance } from '../utils/distance.js';

export class SearchEngine {
  constructor() {
    this.db = getDB();
    this.redis = getRedis();
  }

  async searchByRadius(params) {
    const {
      lat, lng, radius = 10,
      acceptingNewPatients,
      virtualAppointments,
      walkInAvailable,
      wheelchairAccess,
      openAfterHours,
      languages = [],
      specialties = [],
      page = 1,
      limit = 20
    } = params;

    const cacheKey = `search:radius:${JSON.stringify(params)}`;
    
    // Check cache
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    // Build query
    const offset = (page - 1) * limit;
    
    const query = `
      WITH user_location AS (
        SELECT ST_MakePoint($1::float, $2::float)::geography AS point
      ),
      filtered_clinics AS (
        SELECT 
          c.*,
          ST_Distance(
            ST_MakePoint(c.lng, c.lat)::geography,
            u.point
          ) / 1000 as distance_km,
          
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', p.id,
                'name', p.name,
                'type', CASE 
                  WHEN p.is_nurse_practitioner THEN 'nurse'
                  ELSE 'physician'
                END,
                'specialties', p.specialties,
                'languages', p.languages,
                'accepting_new', p.accepts_new_patients
              )
            ) FILTER (WHERE p.id IS NOT NULL),
            '[]'::json
          ) as providers,
          
          array_agg(DISTINCT s.name) FILTER (WHERE s.name IS NOT NULL) as services
          
        FROM clinics c
        CROSS JOIN user_location u
        LEFT JOIN physicians p ON p.clinic_id = c.id
        LEFT JOIN clinic_services cs ON cs.clinic_id = c.id
        LEFT JOIN services s ON s.id = cs.service_id
        
        WHERE ST_DWithin(
          ST_MakePoint(c.lng, c.lat)::geography,
          u.point,
          $3::float * 1000
        )
    `;

    // Apply filters
    const conditions = [];
    const values = [lng, lat, radius];
    let paramIndex = 4;

    if (acceptingNewPatients) {
      conditions.push(`c.accepts_new_patients = true`);
    }

    if (virtualAppointments) {
      conditions.push(`c.offers_virtual = true`);
    }

    if (walkInAvailable) {
      conditions.push(`c.walk_in_available = true`);
    }

    if (wheelchairAccess) {
      conditions.push(`c.wheelchair_access = true`);
    }

    if (languages.length > 0) {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM physicians p2
          WHERE p2.clinic_id = c.id
            AND p2.languages && $${paramIndex}::text[]
        )
      `);
      values.push(languages);
      paramIndex++;
    }

    if (specialties.length > 0) {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM physicians p3
          WHERE p3.clinic_id = c.id
            AND p3.specialties && $${paramIndex}::text[]
        )
      `);
      values.push(specialties);
      paramIndex++;
    }

    let finalQuery = query;
    if (conditions.length > 0) {
      finalQuery += ` AND ${conditions.join(' AND ')}`;
    }

    finalQuery += `
        GROUP BY c.id, u.point
        ORDER BY distance_km ASC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      )
      SELECT * FROM filtered_clinics
    `;

    values.push(limit, offset);

    const results = await this.db.query(finalQuery, values);

    // Cache for 5 minutes
    await this.redis.setEx(cacheKey, 300, JSON.stringify(results));

    return results;
  }

  async searchDirectory(type, params) {
    const { page = 1, limit = 25, ...filters } = params;
    const offset = (page - 1) * limit;

    let query;
    const values = [];

    switch(type) {
      case 'clinics':
        query = `
          SELECT c.*, 
            COUNT(p.id) as physician_count,
            array_agg(DISTINCT s.name) as services
          FROM clinics c
          LEFT JOIN physicians p ON p.clinic_id = c.id
          LEFT JOIN clinic_services cs ON cs.clinic_id = c.id
          LEFT JOIN services s ON s.id = cs.service_id
          WHERE 1=1
        `;
        
        if (filters.pcn) {
          query += ` AND c.pcn_id = $${values.length + 1}`;
          values.push(filters.pcn);
        }
        
        query += `
          GROUP BY c.id
          ORDER BY c.name
          LIMIT $${values.length + 1} OFFSET $${values.length + 2}
        `;
        values.push(limit, offset);
        break;

      case 'physicians':
        query = `
          SELECT p.*, c.name as clinic_name, c.address as clinic_address
          FROM physicians p
          LEFT JOIN clinics c ON c.id = p.clinic_id
          WHERE p.is_nurse_practitioner = false
        `;
        
        if (filters.specialty) {
          query += ` AND $${values.length + 1} = ANY(p.specialties)`;
          values.push(filters.specialty);
        }
        
        query += `
          ORDER BY p.name
          LIMIT $${values.length + 1} OFFSET $${values.length + 2}
        `;
        values.push(limit, offset);
        break;

      case 'nurses':
        query = `
          SELECT p.*, c.name as clinic_name, c.address as clinic_address
          FROM physicians p
          LEFT JOIN clinics c ON c.id = p.clinic_id
          WHERE p.is_nurse_practitioner = true
          ORDER BY p.name
          LIMIT $1 OFFSET $2
        `;
        values.push(limit, offset);
        break;

      default:
        throw new Error('Invalid search type');
    }

    return await this.db.query(query, values);
  }

  async searchForMap(params) {
    const { bounds } = params;
    
    if (!bounds) {
      throw new Error('Map bounds required');
    }

    const [swLat, swLng, neLat, neLng] = bounds.split(',').map(Number);

    const query = `
      SELECT id, name, lat, lng, type,
        accepts_new_patients, walk_in_available
      FROM (
        SELECT 
          id, name, lat, lng, 
          'clinic' as type,
          accepts_new_patients,
          walk_in_available
        FROM clinics
        WHERE lat BETWEEN $1 AND $3
          AND lng BETWEEN $2 AND $4
        LIMIT 100
      ) as locations
    `;

    return await this.db.query(query, [swLat, swLng, neLat, neLng]);
  }
}