import { useCallback, useState } from 'react';

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export const FALLBACK_LOCATION = {
  latitude: 51.5074,
  longitude: -0.1278,
  name: 'London',
  region: 'England',
  country: 'United Kingdom',
};

export function useGeolocation() {
  const [isLocating, setIsLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | undefined>(undefined);

  const requestCurrentPosition = useCallback((): Promise<{
    coords: GeoCoords;
    isFallback: boolean;
    notice?: string;
  }> => {
    setIsLocating(true);
    setGeoNotice(undefined);

    if (!('geolocation' in navigator)) {
      const msg = 'Browser geolocation is unavailable. Showing weather for London.';
      setGeoNotice(msg);
      setIsLocating(false);
      return Promise.resolve({
        coords: { latitude: FALLBACK_LOCATION.latitude, longitude: FALLBACK_LOCATION.longitude },
        isFallback: true,
        notice: msg,
      });
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setIsLocating(false);
          setGeoNotice(undefined);
          resolve({
            coords: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            isFallback: false,
          });
        },
        (error) => {
          setIsLocating(false);
          const msg =
            error.code === error.PERMISSION_DENIED
              ? 'Location permission was declined. Showing London — search any city or retry GPS.'
              : 'Unable to determine your GPS coordinates right now. Showing London.';
          setGeoNotice(msg);
          resolve({
            coords: { latitude: FALLBACK_LOCATION.latitude, longitude: FALLBACK_LOCATION.longitude },
            isFallback: true,
            notice: msg,
          });
        },
        {
          enableHighAccuracy: false,
          timeout: 7000,
          maximumAge: 300000,
        }
      );
    });
  }, []);

  const clearNotice = useCallback(() => setGeoNotice(undefined), []);

  return {
    isLocating,
    geoNotice,
    clearNotice,
    requestCurrentPosition,
  };
}
