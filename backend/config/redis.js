import { createClient } from 'redis';

let redisClient;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  
  redisClient = createClient({ url });

  redisClient.on('error', err => console.error('Redis Client Error', err));

  await redisClient.connect();
  console.log('✅ Connected to Redis');

  return redisClient;
};

export const getRedis = () => {
  if (!redisClient) {
    throw new Error('Redis not initialized. Call connectRedis first.');
  }
  return redisClient;
};

export default getRedis;