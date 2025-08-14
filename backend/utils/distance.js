/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lng1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lng2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

/**
 * Convert degrees to radians
 */
function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Get bounding box for a given center point and radius
 * @param {number} lat - Center latitude
 * @param {number} lng - Center longitude
 * @param {number} radiusKm - Radius in kilometers
 * @returns {object} Bounding box coordinates
 */
export function getBoundingBox(lat, lng, radiusKm) {
  const R = 6371; // Earth's radius in km
  
  // Angular distance in radians
  const radDist = radiusKm / R;
  
  const minLat = lat - (radDist * 180 / Math.PI);
  const maxLat = lat + (radDist * 180 / Math.PI);
  
  const deltaLng = Math.asin(Math.sin(radDist) / Math.cos(lat * Math.PI / 180)) * 180 / Math.PI;
  const minLng = lng - deltaLng;
  const maxLng = lng + deltaLng;
  
  return {
    minLat,
    maxLat,
    minLng,
    maxLng
  };
}

/**
 * Check if a point is within a radius of another point
 */
export function isWithinRadius(centerLat, centerLng, pointLat, pointLng, radiusKm) {
  const distance = calculateDistance(centerLat, centerLng, pointLat, pointLng);
  return distance <= radiusKm;
}

/**
 * Sort locations by distance from a center point
 */
export function sortByDistance(locations, centerLat, centerLng) {
  return locations
    .map(location => ({
      ...location,
      distance: calculateDistance(centerLat, centerLng, location.lat, location.lng)
    }))
    .sort((a, b) => a.distance - b.distance);
}