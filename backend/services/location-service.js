import getDB from '../config/database.js';
import getRedis from '../config/redis.js';
import axios from 'axios';

export class LocationService {
  constructor() {
    this.db = getDB();
    this.redis = getRedis();
    this.mapboxToken = process.env.MAPBOX_ACCESS_TOKEN;
  }

  async autocomplete(query) {
    if (!query || query.length < 2) {
      return [];
    }

    // Check cache
    const cacheKey = `location:autocomplete:${query.toLowerCase()}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    // Search in database first
    const dbResults = await this.db.query(`
      SELECT DISTINCT 
        city || ', ' || province as name,
        city,
        province,
        AVG(lat) as lat,
        AVG(lng) as lng
      FROM clinics
      WHERE city ILIKE $1 || '%'
      GROUP BY city, province
      LIMIT 5
    `, [query]);

    if (dbResults.length > 0) {
      await this.redis.setEx(cacheKey, 3600, JSON.stringify(dbResults));
      return dbResults;
    }

    // Fallback to Mapbox Geocoding
    if (this.mapboxToken) {
      try {
        const response = await axios.get(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`,
          {
            params: {
              access_token: this.mapboxToken,
              country: 'ca',
              types: 'place,locality,neighborhood,postcode',
              limit: 5
            }
          }
        );

        const suggestions = response.data.features.map(feature => ({
          name: feature.place_name,
          lat: feature.center[1],
          lng: feature.center[0],
          type: feature.place_type[0]
        }));

        await this.redis.setEx(cacheKey, 3600, JSON.stringify(suggestions));
        return suggestions;
      } catch (error) {
        console.error('Mapbox geocoding error:', error);
      }
    }

    return [];
  }

  async reverseGeocode(lat, lng) {
    const cacheKey = `location:reverse:${lat}:${lng}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    if (this.mapboxToken) {
      try {
        const response = await axios.get(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json`,
          {
            params: {
              access_token: this.mapboxToken,
              types: 'place,locality',
              limit: 1
            }
          }
        );

        const location = response.data.features[0];
        const result = {
          name: location.place_name,
          city: location.text,
          coordinates: { lat, lng }
        };

        await this.redis.setEx(cacheKey, 86400, JSON.stringify(result));
        return result;
      } catch (error) {
        console.error('Reverse geocoding error:', error);
      }
    }

    return { name: 'Unknown Location', coordinates: { lat, lng } };
  }
}