import getDB from '../config/database.js';
import { cacheMiddleware } from '../middleware/cache.js';

export default async function clinicRoutes(fastify, options) {
  const db = getDB();

  // Get clinic by ID
  fastify.get('/clinics/:id', {
    preHandler: [cacheMiddleware(3600)]
  }, async (request, reply) => {
    const { id } = request.params;
    
    try {
      const clinic = await db`
        SELECT 
          c.*,
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', p.id,
                'name', p.name,
                'designation', p.designation,
                'specialties', p.specialties,
                'languages', p.languages,
                'accepting_new', p.accepts_new_patients
              )
            ) FILTER (WHERE p.id IS NOT NULL),
            '[]'::json
          ) as physicians,
          array_agg(DISTINCT s.name) FILTER (WHERE s.name IS NOT NULL) as services
        FROM clinics c
        LEFT JOIN physicians p ON p.clinic_id = c.id
        LEFT JOIN clinic_services cs ON cs.clinic_id = c.id
        LEFT JOIN services s ON s.id = cs.service_id
        WHERE c.id = ${id}
        GROUP BY c.id
      `.then(rows => rows[0]);

      if (!clinic) {
        return reply.code(404).send({ error: 'Clinic not found' });
      }

      return clinic;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch clinic' });
    }
  });

  // Get clinic physicians
  fastify.get('/clinics/:id/physicians', async (request, reply) => {
    const { id } = request.params;
    
    try {
      const physicians = await db`
        SELECT * FROM physicians
        WHERE clinic_id = ${id}
        ORDER BY name
      `;
      
      return physicians;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch physicians' });
    }
  });

  // Get clinic availability
  fastify.get('/clinics/:id/availability', async (request, reply) => {
    const { id } = request.params;
    const { date, type = 'all' } = request.query;
    
    try {
      const clinic = await db`
        SELECT hours, accepts_new_patients, walk_in_available, offers_virtual
        FROM clinics
        WHERE id = ${id}
      `.then(rows => rows[0]);

      if (!clinic) {
        return reply.code(404).send({ error: 'Clinic not found' });
      }

      // Check if clinic is open on the given date
      const dayOfWeek = new Date(date).toLocaleDateString('en-US', { 
        weekday: 'long' 
      }).toLowerCase();
      
      const hours = clinic.hours[dayOfWeek];
      
      if (!hours || hours.closed) {
        return { available: false, reason: 'Clinic closed on this day' };
      }

      // Check specific availability types
      const availability = {
        available: true,
        hours: hours,
        acceptingNewPatients: clinic.accepts_new_patients,
        walkInAvailable: clinic.walk_in_available,
        virtualAvailable: clinic.offers_virtual
      };

      if (type === 'walk-in' && !clinic.walk_in_available) {
        availability.available = false;
        availability.reason = 'Walk-in not available';
      }

      if (type === 'virtual' && !clinic.offers_virtual) {
        availability.available = false;
        availability.reason = 'Virtual appointments not available';
      }

      return availability;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to check availability' });
    }
  });

  // Update clinic information
  fastify.patch('/clinics/:id', async (request, reply) => {
    const { id } = request.params;
    const updates = request.body;
    
    try {
      const allowedFields = [
        'accepts_new_patients',
        'walk_in_available',
        'offers_virtual',
        'hours'
      ];
      
      const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
          obj[key] = updates[key];
          return obj;
        }, {});

      if (Object.keys(filteredUpdates).length === 0) {
        return reply.code(400).send({ error: 'No valid fields to update' });
      }

      const setClause = Object.keys(filteredUpdates)
        .map((key, index) => `${key} = $${index + 2}`)
        .join(', ');
      
      const values = [id, ...Object.values(filteredUpdates)];
      
      const updated = await db.query(
        `UPDATE clinics SET ${setClause}, updated_at = NOW() 
         WHERE id = $1 RETURNING *`,
        values
      ).then(rows => rows[0]);

      return updated;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to update clinic' });
    }
  });
}