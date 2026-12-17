import { useCallback, useEffect, useState } from 'react';
import { FavoriteCity, LocationInfo } from '../types/weather';

const FAVORITES_STORAGE_KEY = 'aurora_weather_favorites';

function loadFavorites(): FavoriteCity[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FavoriteCity =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.latitude === 'number' &&
        typeof item.longitude === 'number'
    );
  } catch {
    return [];
  }
}

export function isSameCoords(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): boolean {
  return Math.abs(a.latitude - b.latitude) < 0.03 && Math.abs(a.longitude - b.longitude) < 0.03;
}

function toFavoriteCity(location: LocationInfo): FavoriteCity {
  return {
    id: `${location.latitude.toFixed(3)}_${location.longitude.toFixed(3)}`,
    name: location.name,
    region: location.region,
    country: location.country,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    savedAt: new Date().toISOString(),
  };
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteCity[]>(loadFavorites);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota/privacy errors
    }
  }, [favorites]);

  const isFavorite = useCallback(
    (location?: { latitude: number; longitude: number } | null): boolean => {
      if (!location) return false;
      return favorites.some((fav) => isSameCoords(fav, location));
    },
    [favorites]
  );

  const addFavorite = useCallback((location: LocationInfo) => {
    setFavorites((prev) => {
      if (prev.some((fav) => isSameCoords(fav, location))) {
        return prev;
      }
      return [toFavoriteCity(location), ...prev];
    });
  }, []);

  const removeFavorite = useCallback((id: string) => {
    setFavorites((prev) => prev.filter((fav) => fav.id !== id));
  }, []);

  const toggleFavorite = useCallback((location: LocationInfo) => {
    setFavorites((prev) => {
      const existing = prev.find((fav) => isSameCoords(fav, location));
      if (existing) {
        return prev.filter((fav) => fav.id !== existing.id);
      }
      return [toFavoriteCity(location), ...prev];
    });
  }, []);

  return {
    favorites,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
  };
}
