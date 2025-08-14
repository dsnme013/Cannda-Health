import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export function useSearch(location, filters) {
  return useQuery({
    queryKey: ['search', location, filters],
    queryFn: async () => {
      if (!location?.lat || !location?.lng) {
        return [];
      }

      const params = new URLSearchParams({
        lat: location.lat,
        lng: location.lng,
        ...filters
      });

      const response = await api.get(`/search/radius?${params}`);
      return response.data;
    },
    enabled: !!location?.lat && !!location?.lng,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
}