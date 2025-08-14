import { SearchEngine } from '../services/search-engine.js';
import { validateSearchParams } from '../middleware/validation.js';
import { cacheMiddleware } from '../middleware/cache.js';

export default async function searchRoutes(fastify, options) {
  const searchEngine = new SearchEngine();

  // Radius search
  fastify.get('/search/radius', {
    preHandler: [validateSearchParams, cacheMiddleware(300)],
    handler: async (request, reply) => {
      const results = await searchEngine.searchByRadius(request.query);
      return results;
    }
  });

  // Directory search
  fastify.get('/search/directory/:type', {
    preHandler: [cacheMiddleware(600)],
    handler: async (request, reply) => {
      const { type } = request.params;
      const results = await searchEngine.searchDirectory(type, request.query);
      return results;
    }
  });

  // Map search
  fastify.get('/search/map', {
    handler: async (request, reply) => {
      const results = await searchEngine.searchForMap(request.query);
      return results;
    }
  });
}