import { useCallback, useEffect, useRef, useState } from 'react';
import { GeocodingResult, LocationInfo, WeatherBundle } from '../types/weather';
import { reverseGeocode } from '../services/geocoding';
import { fetchWeatherBundle } from '../services/weatherApi';
import { FALLBACK_LOCATION, useGeolocation } from './useGeolocation';

export interface ActiveTarget {
  latitude: number;
  longitude: number;
  knownLocation?: Partial<LocationInfo>;
  isCurrentGps?: boolean;
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherBundle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTarget, setActiveTarget] = useState<ActiveTarget | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const weatherRef = useRef<WeatherBundle | null>(null);
  const { isLocating, geoNotice, clearNotice, requestCurrentPosition } = useGeolocation();

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  const loadWeatherForTarget = useCallback(async (target: ActiveTarget, asRefresh = false) => {
    const requestId = ++requestSeqRef.current;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (asRefresh && weatherRef.current) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const needsReverseGeo = !target.knownLocation?.name;
      const [bundle, resolvedPlace] = await Promise.all([
        fetchWeatherBundle({
          latitude: target.latitude,
          longitude: target.longitude,
          knownLocation: target.knownLocation,
          isCurrentGps: target.isCurrentGps,
          signal: controller.signal,
        }),
        needsReverseGeo
          ? reverseGeocode(target.latitude, target.longitude, controller.signal)
          : Promise.resolve(null),
      ]);

      if (controller.signal.aborted || !isMountedRef.current || requestId !== requestSeqRef.current) {
        return;
      }

      if (resolvedPlace) {
        bundle.location = {
          ...bundle.location,
          name: resolvedPlace.name,
          region: resolvedPlace.region ?? bundle.location.region,
          country: resolvedPlace.country ?? bundle.location.country,
        };
      }

      setWeather(bundle);
      setActiveTarget({
        latitude: target.latitude,
        longitude: target.longitude,
        knownLocation: bundle.location,
        isCurrentGps: target.isCurrentGps,
      });
    } catch (err) {
      if (
        controller.signal.aborted ||
        !isMountedRef.current ||
        requestId !== requestSeqRef.current ||
        (err instanceof Error && err.name === 'AbortError') ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      setError('Could not retrieve live weather data. Please check your connection and try again.');
    } finally {
      if (!controller.signal.aborted && isMountedRef.current && requestId === requestSeqRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  const locateAndLoad = useCallback(async () => {
    const locateSeq = ++requestSeqRef.current;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    setIsLoading(true);
    setError(null);
    const result = await requestCurrentPosition();

    // Ignore stale geolocation resolutions after unmount or a newer city selection
    if (!isMountedRef.current || locateSeq !== requestSeqRef.current) {
      return;
    }

    const target: ActiveTarget = result.isFallback
      ? {
          latitude: FALLBACK_LOCATION.latitude,
          longitude: FALLBACK_LOCATION.longitude,
          knownLocation: {
            name: FALLBACK_LOCATION.name,
            region: FALLBACK_LOCATION.region,
            country: FALLBACK_LOCATION.country,
          },
          isCurrentGps: false,
        }
      : {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          isCurrentGps: true,
        };

    await loadWeatherForTarget(target, false);
  }, [loadWeatherForTarget, requestCurrentPosition]);

  const selectCity = useCallback(
    async (city: GeocodingResult) => {
      clearNotice();
      await loadWeatherForTarget(
        {
          latitude: city.latitude,
          longitude: city.longitude,
          knownLocation: {
            name: city.name,
            region: city.region,
            country: city.country,
            timezone: city.timezone,
          },
          isCurrentGps: false,
        },
        Boolean(weatherRef.current)
      );
    },
    [clearNotice, loadWeatherForTarget]
  );

  const refreshWeather = useCallback(async () => {
    if (!activeTarget) {
      await locateAndLoad();
      return;
    }
    await loadWeatherForTarget(activeTarget, true);
  }, [activeTarget, loadWeatherForTarget, locateAndLoad]);

  const refreshRef = useRef(refreshWeather);
  const lastFetchedMsRef = useRef<number>(0);

  useEffect(() => {
    refreshRef.current = refreshWeather;
  }, [refreshWeather]);

  useEffect(() => {
    if (weather?.fetchedAt) {
      const parsed = Date.parse(weather.fetchedAt);
      if (!Number.isNaN(parsed)) {
        lastFetchedMsRef.current = parsed;
      }
    }
  }, [weather?.fetchedAt]);

  // Auto-refresh every 15 minutes and catch up when returning to a stale tab
  useEffect(() => {
    const AUTO_REFRESH_MS = 15 * 60 * 1000;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshRef.current();
      }
    }, AUTO_REFRESH_MS);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        lastFetchedMsRef.current > 0 &&
        Date.now() - lastFetchedMsRef.current >= AUTO_REFRESH_MS
      ) {
        refreshRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    locateAndLoad();
    return () => {
      isMountedRef.current = false;
      requestSeqRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    weather,
    isLoading,
    isRefreshing,
    isLocating,
    error,
    geoNotice,
    locateAndLoad,
    selectCity,
    refreshWeather,
  };
}
