import axios from 'axios';
import getRedis from '../config/redis.js';
import PQueue from 'p-queue';

export class AlbertaAPIService {
  constructor() {
    this.baseURL = process.env.ALBERTA_API_BASE_URL || 'https://albertafindadoctor.ca';
    this.redis = getRedis();
    this.queue = new PQueue({ concurrency: 2, interval: 1000, intervalCap: 5 });
  }

  async fetchClinics(page = 1, limit = 25) {
    const cacheKey = `alberta:clinics:${page}:${limit}`;
    const cached = await this.redis.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    return this.queue.add(async () => {
      try {
        const response = await axios.get(
          `${this.baseURL}/search/directory/clinics`,
          {
            params: {
              page,
              limit,
              'with[]': ['pcn', 'physicians', 'services', 'physicians.languages', 'physicians.specialties']
            },
            timeout: 10000
          }
        );

        const data = response.data;
        
        // Cache for 1 hour
        await this.redis.setEx(cacheKey, 3600, JSON.stringify(data));
        
        return data;
      } catch (error) {
        console.error('Failed to fetch clinics from Alberta API:', error.message);
        throw error;
      }
    });
  }

  async fetchPhysicians(page = 1, limit = 25, isNursePractitioner = false) {
    const cacheKey = `alberta:physicians:${page}:${limit}:${isNursePractitioner}`;
    const cached = await this.redis.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    return this.queue.add(async () => {
      try {
        const response = await axios.get(
          `${this.baseURL}/search/directory/physicians`,
          {
            params: {
              page,
              limit,
              is_nurse_practitioner: isNursePractitioner ? 1 : 0,
              'with[]': ['pcn', 'clinics', 'languages', 'specialties']
            },
            timeout: 10000
          }
        );

        const data = response.data;
        
        // Cache for 1 hour
        await this.redis.setEx(cacheKey, 3600, JSON.stringify(data));
        
        return data;
      } catch (error) {
        console.error('Failed to fetch physicians from Alberta API:', error.message);
        throw error;
      }
    });
  }

  async searchRadius(lat, lng, radius = 100, limit = 50) {
    const params = new URLSearchParams({
      radius,
      limit,
      anp: 1,
      lat,
      lng,
      'with%5B%5D': 'pcn',
      'with%5B%5D': 'physicians',
      'with%5B%5D': 'physicians.languages',
      'with%5B%5D': 'physicians.specialties'
    });

    return this.queue.add(async () => {
      try {
        const response = await axios.get(
          `${this.baseURL}/search?${params}`,
          { timeout: 10000 }
        );
        
        return response.data;
      } catch (error) {
        console.error('Failed to search radius from Alberta API:', error.message);
        throw error;
      }
    });
  }

  async fetchAllData(onProgress) {
    const allData = {
      clinics: [],
      physicians: [],
      nurses: []
    };

    try {
      // Fetch clinics
      let page = 1;
      let hasMore = true;
      
      while (hasMore) {
        const data = await this.fetchClinics(page, 100);
        allData.clinics.push(...(data.items || []));
        
        hasMore = data.has_next_page || false;
        page++;
        
        if (onProgress) {
          onProgress({
            type: 'clinics',
            fetched: allData.clinics.length,
            page
          });
        }
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Fetch physicians
      page = 1;
      hasMore = true;
      
      while (hasMore) {
        const data = await this.fetchPhysicians(page, 100, false);
        allData.physicians.push(...(data.items || []));
        
        hasMore = data.has_next_page || false;
        page++;
        
        if (onProgress) {
          onProgress({
            type: 'physicians',
            fetched: allData.physicians.length,
            page
          });
        }
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Fetch nurse practitioners
      page = 1;
      hasMore = true;
      
      while (hasMore) {
        const data = await this.fetchPhysicians(page, 100, true);
        allData.nurses.push(...(data.items || []));
        
        hasMore = data.has_next_page || false;
        page++;
        
        if (onProgress) {
          onProgress({
            type: 'nurses',
            fetched: allData.nurses.length,
            page
          });
        }
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      return allData;
    } catch (error) {
      console.error('Failed to fetch all data:', error);
      throw error;
    }
  }
}