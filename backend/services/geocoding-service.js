import axios from 'axios';
import getRedis from '../config/redis.js';

export class GeocodingService {
  constructor() {
    this.redis = getRedis();
    this.mapboxToken = process.env.MAPBOX_ACCESS_TOKEN;
    this.googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
  }

  async geocodeAddress(address) {
    // Check cache first
    const cacheKey = `geocode:${address.toLowerCase().replace(/\s+/g, '-')}`;
    const cached = await this.redis.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    let result = null;

    // Try Mapbox first
    if (this.mapboxToken) {
      result = await this.geocodeWithMapbox(address);
    }

    // Fallback to Google if Mapbox fails
    if (!result && this.googleApiKey) {
      result = await this.geocodeWithGoogle(address);
    }

    if (result) {
      // Cache for 30 days
      await this.redis.setEx(cacheKey, 2592000, JSON.stringify(result));
    }

    return result;
  }

  async geocodeWithMapbox(address) {
    try {
      const response = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json`,
        {
          params: {
            access_token: this.mapboxToken,
            country: 'ca',
            limit: 1
          }
        }
      );

      if (response.data.features && response.data.features.length > 0) {
        const feature = response.data.features[0];
        return {
          lat: feature.center[1],
          lng: feature.center[0],
          formatted_address: feature.place_name,
          confidence: feature.relevance
        };
      }
    } catch (error) {
      console.error('Mapbox geocoding error:', error);
    }

    return null;
  }

  async geocodeWithGoogle(address) {
    try {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/geocode/json',
        {
          params: {
            address: address,
            key: this.googleApiKey,
            region: 'ca'
          }
        }
      );

      if (response.data.results && response.data.results.length > 0) {
        const result = response.data.results[0];
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          formatted_address: result.formatted_address,
          confidence: 1
        };
      }
    } catch (error) {
      console.error('Google geocoding error:', error);
    }

    return null;
  }

  async batchGeocode(addresses) {
    const results = [];
    
    for (const address of addresses) {
      const result = await this.geocodeAddress(address);
      results.push(result);
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return results;
  }
}