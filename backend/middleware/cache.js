import getRedis from '../config/redis.js';

export const cacheMiddleware = (ttl = 300) => {
  return async (request, reply) => {
    const redis = getRedis();
    
    // Generate cache key from URL and query params
    const cacheKey = `cache:${request.method}:${request.url}`;
    
    try {
      // Check if cached response exists
      const cached = await redis.get(cacheKey);
      
      if (cached) {
        reply.header('X-Cache', 'HIT');
        reply.type('application/json');
        reply.send(cached);
        return;
      }
      
      // Store original send function
      const originalSend = reply.send.bind(reply);
      
      // Override send to cache the response
      reply.send = function(payload) {
        // Cache the response
        redis.setEx(cacheKey, ttl, JSON.stringify(payload)).catch(err => {
          console.error('Cache write error:', err);
        });
        
        reply.header('X-Cache', 'MISS');
        originalSend(payload);
      };
      
    } catch (error) {
      console.error('Cache middleware error:', error);
      // Continue without caching on error
    }
  };
};

export const clearCache = async (pattern = '*') => {
  const redis = getRedis();
  
  try {
    const keys = await redis.keys(`cache:${pattern}`);
    
    if (keys.length > 0) {
      await redis.del(keys);
    }
    
    return keys.length;
  } catch (error) {
    console.error('Clear cache error:', error);
    return 0;
  }
};