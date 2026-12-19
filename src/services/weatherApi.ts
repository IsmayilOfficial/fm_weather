import {
  AirQualityData,
  CurrentConditions,
  DailyForecastItem,
  FavoriteCity,
  FavoriteWeatherSnapshot,
  HourlyPoint,
  LocationInfo,
  WeatherAlert,
  WeatherBundle,
} from '../types/weather';
import { formatHourLabel } from '../utils/temperature';
import { mapOwmCondition, mapWmoCondition } from '../utils/weatherConditions';

interface FetchWeatherParams {
  latitude: number;
  longitude: number;
  knownLocation?: Partial<LocationInfo>;
  isCurrentGps?: boolean;
  signal?: AbortSignal;
}

interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m?: number;
    dew_point_2m?: number;
    apparent_temperature?: number;
    is_day: number;
    weather_code: number;
    surface_pressure?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    cloud_cover?: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature?: number[];
    precipitation_probability?: number[];
    weather_code: number[];
    visibility?: number[];
    uv_index?: number[];
    is_day?: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise?: string[];
    sunset?: string[];
    uv_index_max?: number[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
  };
}

function formatDayMeta(dateStr: string, index: number): { dayName: string; shortDate: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const shortDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  if (index === 0) return { dayName: 'Today', shortDate };
  if (index === 1) return { dayName: 'Tomorrow', shortDate };
  const dayName = date.toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
  return { dayName, shortDate };
}

function unixToLocalIso(unixSec: number, offsetSec: number): string {
  const local = new Date((unixSec + offsetSec) * 1000);
  return local.toISOString().slice(0, 19);
}

async function fetchFromOpenWeatherOneCall(
  apiKey: string,
  params: FetchWeatherParams
): Promise<WeatherBundle | null> {
  const url = `https://api.openweathermap.org/data/2.5/onecall?lat=${params.latitude}&lon=${params.longitude}&exclude=minutely&appid=${encodeURIComponent(apiKey)}&units=metric`;
  const res = await fetch(url, { signal: params.signal });
  if (!res.ok) return null;

  const data = await res.json();
  if (!data?.current || !Array.isArray(data.daily) || data.daily.length === 0) {
    return null;
  }

  const offsetSec: number = data.timezone_offset ?? 0;
  const currentWeatherMeta = data.current.weather?.[0];
  const currentCondition = mapOwmCondition(
    currentWeatherMeta?.id ?? 800,
    currentWeatherMeta?.main ?? 'Clear',
    currentWeatherMeta?.description ?? 'Clear sky',
    currentWeatherMeta?.icon ?? '01d'
  );

  const hourly: HourlyPoint[] = Array.isArray(data.hourly)
    ? data.hourly.slice(0, 24).map((h: Record<string, unknown>, idx: number) => {
        const w = (h.weather as Array<{ id: number; main: string; description: string; icon: string }> | undefined)?.[0];
        const iso = unixToLocalIso(Number(h.dt), offsetSec);
        return {
          timeIso: iso,
          hourLabel: formatHourLabel(iso, idx === 0),
          tempC: Number(h.temp),
          feelsLikeC: typeof h.feels_like === 'number' ? h.feels_like : undefined,
          precipitationProb: typeof h.pop === 'number' ? Math.round(h.pop * 100) : undefined,
          condition: mapOwmCondition(
            w?.id ?? 800,
            w?.main ?? 'Clear',
            w?.description ?? '',
            w?.icon ?? '01d'
          ),
          isCurrentHour: idx === 0,
        };
      })
    : [];

  const daily: DailyForecastItem[] = data.daily.slice(0, 7).map((d: Record<string, unknown>, idx: number) => {
    const w = (d.weather as Array<{ id: number; main: string; description: string; icon: string }> | undefined)?.[0];
    const dateIso = unixToLocalIso(Number(d.dt), offsetSec).slice(0, 10);
    const { dayName, shortDate } = formatDayMeta(dateIso, idx);
    const tempObj = d.temp as { min: number; max: number };
    return {
      dateIso,
      dayName,
      shortDate,
      highC: Number(tempObj.max),
      lowC: Number(tempObj.min),
      precipitationProbMax: typeof d.pop === 'number' ? Math.round(d.pop * 100) : undefined,
      uvIndexMax: typeof d.uvi === 'number' ? d.uvi : undefined,
      windSpeedMaxMs: typeof d.wind_speed === 'number' ? d.wind_speed : undefined,
      sunriseIso: typeof d.sunrise === 'number' ? unixToLocalIso(d.sunrise, offsetSec) : undefined,
      sunsetIso: typeof d.sunset === 'number' ? unixToLocalIso(d.sunset, offsetSec) : undefined,
      condition: mapOwmCondition(
        w?.id ?? 800,
        w?.main ?? 'Clear',
        w?.description ?? '',
        w?.icon ?? '01d'
      ),
    };
  });

  const alerts: WeatherAlert[] = Array.isArray(data.alerts)
    ? data.alerts.slice(0, 3).map((a: Record<string, unknown>, idx: number) => ({
        id: `owm_${String(a.start ?? idx)}_${idx}`,
        event: String(a.event || 'Weather Advisory'),
        description: String(a.description || '').trim(),
        severity: 'warning' as const,
        source: String(a.sender_name || 'OpenWeather'),
        endsAt: typeof a.end === 'number' ? unixToLocalIso(a.end, offsetSec) : undefined,
      }))
    : [];

  return {
    location: {
      name: params.knownLocation?.name || 'Current Location',
      region: params.knownLocation?.region,
      country: params.knownLocation?.country,
      latitude: params.latitude,
      longitude: params.longitude,
      timezone: data.timezone || params.knownLocation?.timezone || 'UTC',
      utcOffsetSeconds: offsetSec,
      isCurrentGps: params.isCurrentGps,
    },
    source: 'openweather',
    fetchedAt: new Date().toISOString(),
    current: {
      tempC: Number(data.current.temp),
      feelsLikeC: typeof data.current.feels_like === 'number' ? data.current.feels_like : undefined,
      humidity: typeof data.current.humidity === 'number' ? data.current.humidity : undefined,
      dewPointC: typeof data.current.dew_point === 'number' ? data.current.dew_point : undefined,
      windSpeedMs: typeof data.current.wind_speed === 'number' ? data.current.wind_speed : undefined,
      windDirectionDeg: typeof data.current.wind_deg === 'number' ? data.current.wind_deg : undefined,
      pressureHpa: typeof data.current.pressure === 'number' ? data.current.pressure : undefined,
      visibilityMeters: typeof data.current.visibility === 'number' ? data.current.visibility : undefined,
      uvIndex: typeof data.current.uvi === 'number' ? data.current.uvi : undefined,
      cloudCover: typeof data.current.clouds === 'number' ? data.current.clouds : undefined,
      condition: currentCondition,
    },
    alerts: alerts.length > 0 ? alerts : undefined,
    today: {
      highC: daily[0].highC,
      lowC: daily[0].lowC,
      sunriseIso: daily[0].sunriseIso,
      sunsetIso: daily[0].sunsetIso,
      precipitationProbMax: daily[0].precipitationProbMax,
    },
    hourly,
    daily,
  };
}

async function fetchFromOpenMeteo(params: FetchWeatherParams): Promise<WeatherBundle> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${params.latitude}&longitude=${params.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,cloud_cover` +
    `&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,visibility,uv_index,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max` +
    `&wind_speed_unit=ms&timezone=auto&forecast_days=7`;

  const res = await fetch(url, { signal: params.signal });
  if (!res.ok) {
    throw new Error('Unable to fetch weather forecast');
  }

  const data: OpenMeteoResponse = await res.json();
  const currentTimePrefix = data.current.time.slice(0, 13);
  let hourlyStartIdx = data.hourly.time.findIndex((t) => t.startsWith(currentTimePrefix));
  if (hourlyStartIdx < 0) hourlyStartIdx = 0;

  const hourly: HourlyPoint[] = [];
  const endIdx = Math.min(hourlyStartIdx + 24, data.hourly.time.length);
  for (let i = hourlyStartIdx; i < endIdx; i++) {
    const timeIso = data.hourly.time[i];
    const isCurrent = i === hourlyStartIdx;
    const isDay = (data.hourly.is_day?.[i] ?? data.current.is_day) === 1;
    hourly.push({
      timeIso,
      hourLabel: formatHourLabel(timeIso, isCurrent),
      tempC: data.hourly.temperature_2m[i],
      feelsLikeC: data.hourly.apparent_temperature?.[i],
      precipitationProb: data.hourly.precipitation_probability?.[i],
      condition: mapWmoCondition(data.hourly.weather_code[i], isDay),
      isCurrentHour: isCurrent,
    });
  }

  const daily: DailyForecastItem[] = data.daily.time.slice(0, 7).map((dateIso, idx) => {
    const { dayName, shortDate } = formatDayMeta(dateIso, idx);
    return {
      dateIso,
      dayName,
      shortDate,
      highC: data.daily.temperature_2m_max[idx],
      lowC: data.daily.temperature_2m_min[idx],
      precipitationProbMax: data.daily.precipitation_probability_max?.[idx],
      uvIndexMax: data.daily.uv_index_max?.[idx],
      windSpeedMaxMs: data.daily.wind_speed_10m_max?.[idx],
      sunriseIso: data.daily.sunrise?.[idx],
      sunsetIso: data.daily.sunset?.[idx],
      condition: mapWmoCondition(data.daily.weather_code[idx], true),
    };
  });

  const currentVisibility = data.hourly.visibility?.[hourlyStartIdx];
  const currentUv = data.hourly.uv_index?.[hourlyStartIdx];
  const isDayNow = data.current.is_day === 1;

  return {
    location: {
      name: params.knownLocation?.name || 'Current Location',
      region: params.knownLocation?.region,
      country: params.knownLocation?.country,
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone || params.knownLocation?.timezone || 'UTC',
      utcOffsetSeconds: data.utc_offset_seconds ?? 0,
      isCurrentGps: params.isCurrentGps,
    },
    source: 'open-meteo',
    fetchedAt: new Date().toISOString(),
    current: {
      tempC: data.current.temperature_2m,
      feelsLikeC: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      dewPointC: data.current.dew_point_2m,
      windSpeedMs: data.current.wind_speed_10m,
      windDirectionDeg: data.current.wind_direction_10m,
      pressureHpa: data.current.surface_pressure,
      visibilityMeters: typeof currentVisibility === 'number' ? currentVisibility : undefined,
      uvIndex: typeof currentUv === 'number' ? currentUv : undefined,
      cloudCover: data.current.cloud_cover,
      condition: mapWmoCondition(data.current.weather_code, isDayNow),
    },
    today: {
      highC: daily[0]?.highC ?? data.current.temperature_2m,
      lowC: daily[0]?.lowC ?? data.current.temperature_2m,
      sunriseIso: daily[0]?.sunriseIso,
      sunsetIso: daily[0]?.sunsetIso,
      precipitationProbMax: daily[0]?.precipitationProbMax,
    },
    hourly,
    daily,
  };
}

async function fetchAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<AirQualityData | undefined> {
  try {
    if (signal?.aborted) return undefined;
    const url =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
      `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone`;
    const res = await fetch(url, { signal });
    if (!res.ok) return undefined;
    const data = await res.json();
    const cur = data?.current;
    if (!cur) return undefined;

    const aqi: AirQualityData = {
      usAqi: typeof cur.us_aqi === 'number' ? cur.us_aqi : undefined,
      europeanAqi: typeof cur.european_aqi === 'number' ? cur.european_aqi : undefined,
      pm25: typeof cur.pm2_5 === 'number' ? cur.pm2_5 : undefined,
      pm10: typeof cur.pm10 === 'number' ? cur.pm10 : undefined,
      ozone: typeof cur.ozone === 'number' ? cur.ozone : undefined,
      nitrogenDioxide: typeof cur.nitrogen_dioxide === 'number' ? cur.nitrogen_dioxide : undefined,
      sulphurDioxide: typeof cur.sulphur_dioxide === 'number' ? cur.sulphur_dioxide : undefined,
      carbonMonoxide: typeof cur.carbon_monoxide === 'number' ? cur.carbon_monoxide : undefined,
    };

    const hasAnyValue = Object.values(aqi).some((v) => typeof v === 'number');
    return hasAnyValue ? aqi : undefined;
  } catch {
    return undefined;
  }
}

function deriveConditionAlerts(
  current: CurrentConditions,
  airQuality?: AirQualityData
): WeatherAlert[] {
  const derived: WeatherAlert[] = [];

  if (current.condition.category === 'thunderstorm') {
    derived.push({
      id: 'derived_thunderstorm',
      event: 'Thunderstorm Advisory',
      description: 'Active thunderstorm conditions reported nearby. Consider staying indoors away from open areas.',
      severity: 'warning',
      source: 'Live Conditions',
    });
  } else if (
    current.condition.code === 65 ||
    current.condition.code === 66 ||
    current.condition.code === 67 ||
    current.condition.code === 75 ||
    current.condition.code === 82 ||
    current.condition.code === 86
  ) {
    derived.push({
      id: `derived_precip_${current.condition.code}`,
      event: `${current.condition.label} Advisory`,
      description: 'Heavy or freezing precipitation is active. Reduced visibility and slick surfaces are possible.',
      severity: 'advisory',
      source: 'Live Conditions',
    });
  }

  if (typeof current.windSpeedMs === 'number' && current.windSpeedMs >= 13.9) {
    derived.push({
      id: 'derived_wind',
      event: 'Strong Wind Advisory',
      description: `Sustained winds around ${Math.round(current.windSpeedMs * 3.6)} km/h (${Math.round(current.windSpeedMs * 2.237)} mph). Secure loose outdoor items.`,
      severity: 'advisory',
      source: 'Live Conditions',
    });
  }

  if (typeof current.uvIndex === 'number' && current.uvIndex >= 8) {
    derived.push({
      id: 'derived_uv',
      event: 'High UV Advisory',
      description: `Current UV index is ${current.uvIndex.toFixed(1)}. Use SPF 30+, sunglasses, and seek shade during peak hours.`,
      severity: 'info',
      source: 'Live Conditions',
    });
  }

  if (typeof airQuality?.usAqi === 'number' && airQuality.usAqi >= 101) {
    derived.push({
      id: 'derived_aqi',
      event: 'Air Quality Advisory',
      description: `US AQI is elevated at ${Math.round(airQuality.usAqi)}. Sensitive groups should consider limiting prolonged outdoor exertion.`,
      severity: airQuality.usAqi >= 151 ? 'warning' : 'advisory',
      source: 'Air Quality Monitor',
    });
  }

  return derived;
}

export async function fetchWeatherBundle(params: FetchWeatherParams): Promise<WeatherBundle> {
  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

  const primaryPromise = (async (): Promise<WeatherBundle> => {
    if (apiKey && apiKey.trim().length > 0) {
      try {
        const owmBundle = await fetchFromOpenWeatherOneCall(apiKey.trim(), params);
        if (owmBundle) return owmBundle;
      } catch (err) {
        if (params.signal?.aborted || (err as Error)?.name === 'AbortError') throw err;
      }
    }
    return fetchFromOpenMeteo(params);
  })();

  const [bundle, airQuality] = await Promise.all([
    primaryPromise,
    fetchAirQuality(params.latitude, params.longitude, params.signal),
  ]);

  if (airQuality) {
    bundle.airQuality = airQuality;
  }

  const existingAlerts = bundle.alerts ?? [];
  const derivedAlerts = existingAlerts.length > 0 ? [] : deriveConditionAlerts(bundle.current, airQuality);
  const combinedAlerts = [...existingAlerts, ...derivedAlerts];
  if (combinedAlerts.length > 0) {
    bundle.alerts = combinedAlerts;
  }

  return bundle;
}

const snapshotCache = new Map<string, FavoriteWeatherSnapshot>();
const SNAPSHOT_TTL_MS = 3 * 60 * 1000;

export async function fetchFavoriteSnapshots(
  favorites: FavoriteCity[],
  signal?: AbortSignal
): Promise<Record<string, FavoriteWeatherSnapshot>> {
  const now = Date.now();
  const output: Record<string, FavoriteWeatherSnapshot> = {};
  const missing: FavoriteCity[] = [];

  for (const fav of favorites) {
    const cached = snapshotCache.get(fav.id);
    if (cached && now - cached.fetchedAt < SNAPSHOT_TTL_MS) {
      output[fav.id] = cached;
    } else {
      missing.push(fav);
    }
  }

  if (missing.length === 0) return output;

  const lats = missing.map((f) => f.latitude.toFixed(4)).join(',');
  const lons = missing.map((f) => f.longitude.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,is_day&timezone=auto`;

  const res = await fetch(url, { signal });
  if (!res.ok) return output;

  const raw = await res.json();
  const list: Array<{
    current?: { temperature_2m: number; weather_code: number; is_day: number };
  }> = Array.isArray(raw) ? raw : [raw];

  missing.forEach((fav, idx) => {
    const current = list[idx]?.current;
    if (current && typeof current.temperature_2m === 'number') {
      const snap: FavoriteWeatherSnapshot = {
        tempC: current.temperature_2m,
        condition: mapWmoCondition(current.weather_code ?? 0, (current.is_day ?? 1) === 1),
        fetchedAt: Date.now(),
      };
      snapshotCache.set(fav.id, snap);
      output[fav.id] = snap;
    }
  });

  return output;
}
