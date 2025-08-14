import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import getRedis from '../config/redis.js';
import { CONSTANTS } from '../config/constants.js';

/**
 * Create a rate limiter with Redis store
 */
const createRateLimiter = (options = {}) => {
  const redis = getRedis();
  
  const defaultOptions = {
    windowMs: CONSTANTS.API.RATE_LIMIT_WINDOW,
    max: CONSTANTS.API.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Too many requests',
        message: 'Please try again later',
        retryAfter: Math.round(options.windowMs / 1000) || 60,
      });
    },
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health';
    },
  };

  // Use Redis store if available
  if (redis) {
    defaultOptions.store = new RedisStore({
      client: redis,
      prefix: 'rate-limit:',
    });
  }

  return rateLimit({ ...defaultOptions, ...options });
};

/**
 * General API rate limiter
 */
export const generalRateLimiter = createRateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: 'Too many requests from this IP, please try again later',
});

/**
 * Strict rate limiter for sensitive endpoints
 */
export const strictRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per 15 minutes
  message: 'Too many attempts, please try again later',
  skipSuccessfulRequests: true,
});

/**
 * Search endpoint rate limiter
 */
export const searchRateLimiter = createRateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 searches per minute
  message: 'Too many search requests, please try again later',
});

/**
 * Appointment booking rate limiter
 */
export const appointmentRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 appointment bookings per hour
  message: 'Too many appointment bookings, please try again later',
  skipSuccessfulRequests: false,
});

/**
 * Auth endpoints rate limiter
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes
  message: 'Too many authentication attempts, please try again later',
  skipSuccessfulRequests: true,
});

/**
 * File upload rate limiter
 */
export const uploadRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  message: 'Too many file uploads, please try again later',
});

/**
 * Dynamic rate limiter based on user role
 */
export const dynamicRateLimiter = (req, res, next) => {
  // Check if user is authenticated
  const isAuthenticated = req.user ? true : false;
  const isAdmin = req.user?.role === 'admin';
  
  let limiter;
  
  if (isAdmin) {
    // No rate limiting for admins
    return next();
  } else if (isAuthenticated) {
    // Higher limits for authenticated users
    limiter = createRateLimiter({
      windowMs: 1 * 60 * 1000,
      max: 200,
    });
  } else {
    // Standard limits for anonymous users
    limiter = createRateLimiter({
      windowMs: 1 * 60 * 1000,
      max: 50,
    });
  }
  
  return limiter(req, res, next);
};

/**
 * IP-based rate limiter with different limits per endpoint
 */
export const createEndpointRateLimiter = (endpoint, limits = {}) => {
  const endpointLimits = {
    '/api/search': { windowMs: 60000, max: 30 },
    '/api/appointments': { windowMs: 3600000, max: 10 },
    '/api/clinics': { windowMs: 60000, max: 60 },
    '/api/locations': { windowMs: 60000, max: 100 },
    ...limits,
  };

  const config = endpointLimits[endpoint] || { windowMs: 60000, max: 100 };
  
  return createRateLimiter(config);
};

/**
 * Sliding window rate limiter
 */
export class SlidingWindowRateLimiter {
  constructor(options = {}) {
    this.windowMs = options.windowMs || 60000;
    this.max = options.max || 100;
    this.redis = getRedis();
  }

  async isAllowed(key) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    // Remove old entries
    await this.redis.zRemRangeByScore(key, '-inf', windowStart);
    
    // Count requests in current window
    const count = await this.redis.zCard(key);
    
    if (count < this.max) {
      // Add current request
      await this.redis.zAdd(key, now, `${now}-${Math.random()}`);
      await this.redis.expire(key, Math.ceil(this.windowMs / 1000));
      return true;
    }
    
    return false;
  }

  middleware() {
    return async (req, res, next) => {
      const key = `sliding:${req.ip}:${req.path}`;
      const allowed = await this.isAllowed(key);
      
      if (!allowed) {
        return res.status(429).json({
          error: 'Rate limit exceeded',
          message: 'Too many requests, please try again later',
        });
      }
      
      next();
    };
  }
}

/**
 * Token bucket rate limiter
 */
export class TokenBucketRateLimiter {
  constructor(options = {}) {
    this.capacity = options.capacity || 10;
    this.refillRate = options.refillRate || 1; // tokens per second
    this.redis = getRedis();
  }

  async consume(key, tokens = 1) {
    const now = Date.now();
    const bucketKey = `bucket:${key}`;
    
    // Get current bucket state
    let bucket = await this.redis.get(bucketKey);
    
    if (!bucket) {
      bucket = {
        tokens: this.capacity,
        lastRefill: now,
      };
    } else {
      bucket = JSON.parse(bucket);
      
      // Refill tokens based on time passed
      const timePassed = (now - bucket.lastRefill) / 1000;
      const tokensToAdd = timePassed * this.refillRate;
      bucket.tokens = Math.min(this.capacity, bucket.tokens + tokensToAdd);
      bucket.lastRefill = now;
    }

    if (bucket.tokens >= tokens) {
      bucket.tokens -= tokens;
      await this.redis.setEx(bucketKey, 3600, JSON.stringify(bucket));
      return true;
    }

    return false;
  }

  middleware(tokens = 1) {
    return async (req, res, next) => {
      const key = `${req.ip}:${req.path}`;
      const allowed = await this.consume(key, tokens);
      
      if (!allowed) {
        return res.status(429).json({
          error: 'Rate limit exceeded',
          message: 'Insufficient tokens, please wait before retrying',
        });
      }
      
      next();
    };
  }
}

/**
 * Apply rate limiting to specific routes
 */
export const applyRateLimiting = (app) => {
  // General rate limiting for all routes
  app.use('/api/', generalRateLimiter);
  
  // Specific endpoint rate limiting
  app.use('/api/search', searchRateLimiter);
  app.use('/api/appointments', appointmentRateLimiter);
  app.use('/api/auth', authRateLimiter);
  app.use('/api/upload', uploadRateLimiter);
  
  // Sliding window for critical endpoints
  const slidingLimiter = new SlidingWindowRateLimiter({
    windowMs: 60000,
    max: 10,
  });
  app.use('/api/appointments/book', slidingLimiter.middleware());
  
  // Token bucket for API-intensive operations
  const tokenBucket = new TokenBucketRateLimiter({
    capacity: 100,
    refillRate: 10,
  });
  app.use('/api/sync', tokenBucket.middleware(10));
};

export default {
  generalRateLimiter,
  strictRateLimiter,
  searchRateLimiter,
  appointmentRateLimiter,
  authRateLimiter,
  uploadRateLimiter,
  dynamicRateLimiter,
  createEndpointRateLimiter,
  SlidingWindowRateLimiter,
  TokenBucketRateLimiter,
  applyRateLimiting,
};