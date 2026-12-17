export type ThemeMode = 'dark' | 'light';

export type TemperatureUnit = 'C' | 'F';

export type WeatherCategory =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm';

export interface WeatherCondition {
  code: number;
  label: string;
  description: string;
  category: WeatherCategory;
  isDay: boolean;
  owmIcon?: string;
}

export interface LocationInfo {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  isCurrentGps?: boolean;
}

export interface GeocodingResult {
  id: string;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface CurrentConditions {
  tempC: number;
  feelsLikeC?: number;
  humidity?: number;
  windSpeedMs?: number;
  windDirectionDeg?: number;
  pressureHpa?: number;
  visibilityMeters?: number;
  uvIndex?: number;
  cloudCover?: number;
  condition: WeatherCondition;
}

export interface HourlyPoint {
  timeIso: string;
  hourLabel: string;
  tempC: number;
  feelsLikeC?: number;
  precipitationProb?: number;
  condition: WeatherCondition;
  isCurrentHour: boolean;
}

export interface DailyForecastItem {
  dateIso: string;
  dayName: string;
  shortDate: string;
  highC: number;
  lowC: number;
  precipitationProbMax?: number;
  uvIndexMax?: number;
  windSpeedMaxMs?: number;
  sunriseIso?: string;
  sunsetIso?: string;
  condition: WeatherCondition;
}

export interface WeatherBundle {
  location: LocationInfo;
  source: 'openweather' | 'open-meteo';
  fetchedAt: string;
  current: CurrentConditions;
  today: {
    highC: number;
    lowC: number;
    sunriseIso?: string;
    sunsetIso?: string;
    precipitationProbMax?: number;
  };
  hourly: HourlyPoint[];
  daily: DailyForecastItem[];
}

export interface FavoriteCity {
  id: string;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  savedAt: string;
}

export interface FavoriteWeatherSnapshot {
  tempC: number;
  condition: WeatherCondition;
  fetchedAt: number;
}
