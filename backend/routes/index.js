import searchRoutes from './search.js';
import locationRoutes from './locations.js';
import clinicRoutes from './clinics.js';
import appointmentRoutes from './appointments.js';
import syncRoutes from './sync.js';

export default async function routes(fastify, options) {
  // Register all route modules
  await fastify.register(searchRoutes);
  await fastify.register(locationRoutes);
  await fastify.register(clinicRoutes);
  await fastify.register(appointmentRoutes);
  await fastify.register(syncRoutes);

  // Base route
  fastify.get('/', async (request, reply) => {
    return {
      name: 'Healthcare Provider Search API',
      version: '1.0.0',
      status: 'running',
      endpoints: {
        search: '/api/search/*',
        locations: '/api/locations/*',
        clinics: '/api/clinics/*',
        appointments: '/api/appointments/*',
        sync: '/api/sync/*'
      }
    };
  });
}