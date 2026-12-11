import { GeocodingResult } from '../types/weather';

interface OpenMeteoGeoItem {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

export async function searchLocations(query: string, signal?: AbortSignal): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

  if (apiKey && apiKey.trim().length > 0) {
    try {
      const owmRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(trimmed)}&limit=6&appid=${encodeURIComponent(apiKey.trim())}`,
        { signal }
      );
      if (owmRes.ok) {
        const items: Array<{ name: string; state?: string; country?: string; lat: number; lon: number }> =
          await owmRes.json();
        if (items.length > 0) {
          return items.map((item, idx) => ({
            id: `${item.lat.toFixed(4)}_${item.lon.toFixed(4)}_${idx}`,
            name: item.name,
            region: item.state,
            country: item.country,
            latitude: item.lat,
            longitude: item.lon,
          }));
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }
  }

  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`,
    { signal }
  );

  if (!res.ok) {
    throw new Error('Location search failed');
  }

  const data: { results?: OpenMeteoGeoItem[] } = await res.json();
  if (!data.results) return [];

  return data.results.map((item) => ({
    id: String(item.id),
    name: item.name,
    region: item.admin1,
    country: item.country,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
  }));
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<{ name: string; region?: string; country?: string }> {
  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

  if (apiKey && apiKey.trim().length > 0) {
    try {
      const owmRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${encodeURIComponent(apiKey.trim())}`,
        { signal }
      );
      if (owmRes.ok) {
        const items: Array<{ name: string; state?: string; country?: string }> = await owmRes.json();
        if (items[0]?.name) {
          return {
            name: items[0].name,
            region: items[0].state,
            country: items[0].country,
          };
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }
  }

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      { signal }
    );
    if (res.ok) {
      const data: {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
      } = await res.json();
      const cityName = data.city || data.locality || data.principalSubdivision;
      if (cityName) {
        return {
          name: cityName,
          region: data.principalSubdivision && data.principalSubdivision !== cityName ? data.principalSubdivision : undefined,
          country: data.countryName,
        };
      }
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
  }

  const latLabel = `${Math.abs(latitude).toFixed(2)}° ${latitude >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(longitude).toFixed(2)}° ${longitude >= 0 ? 'E' : 'W'}`;
  return { name: `${latLabel}, ${lonLabel}` };
}
