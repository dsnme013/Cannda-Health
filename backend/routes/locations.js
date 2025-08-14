import { LocationService } from '../services/location-service.js';
import { GeocodingService } from '../services/geocoding-service.js';

export default async function locationRoutes(fastify, options) {
  const locationService = new LocationService();
  const geocodingService = new GeocodingService();

  // Location autocomplete
  fastify.get('/locations/autocomplete', async (request, reply) => {
    const { q } = request.query;
    
    if (!q || q.length < 2) {
      return [];
    }

    try {
      const suggestions = await locationService.autocomplete(q);
      return suggestions;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch suggestions' });
    }
  });

  // Reverse geocoding
  fastify.get('/locations/reverse', async (request, reply) => {
    const { lat, lng } = request.query;
    
    if (!lat || !lng) {
      return reply.code(400).send({ error: 'Latitude and longitude required' });
    }

    try {
      const location = await locationService.reverseGeocode(
        parseFloat(lat),
        parseFloat(lng)
      );
      return location;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to reverse geocode' });
    }
  });

  // Get nearby locations
  fastify.get('/locations/nearby', async (request, reply) => {
    const { lat, lng, radius = 10 } = request.query;
    
    try {
      const locations = await locationService.getNearbyLocations(
        parseFloat(lat),
        parseFloat(lng),
        parseInt(radius)
      );
      return locations;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to fetch nearby locations' });
    }
  });

  // Geocode address
  fastify.post('/locations/geocode', async (request, reply) => {
    const { address } = request.body;
    
    if (!address) {
      return reply.code(400).send({ error: 'Address required' });
    }

    try {
      const coordinates = await geocodingService.geocodeAddress(address);
      return coordinates;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to geocode address' });
    }
  });
}