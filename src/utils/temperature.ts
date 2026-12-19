import { TemperatureUnit } from '../types/weather';

export function convertTemp(tempC: number, unit: TemperatureUnit): number {
  if (unit === 'F') {
    return (tempC * 9) / 5 + 32;
  }
  return tempC;
}

export function formatTemp(tempC: number, unit: TemperatureUnit, withUnit = false): string {
  const val = Math.round(convertTemp(tempC, unit));
  return withUnit ? `${val}°${unit}` : `${val}°`;
}

export function formatWindSpeed(speedMs: number, unit: TemperatureUnit): { value: string; unitLabel: string } {
  if (unit === 'F') {
    const mph = speedMs * 2.23694;
    return { value: `${Math.round(mph)}`, unitLabel: 'mph' };
  }
  const kmh = speedMs * 3.6;
  return { value: `${Math.round(kmh)}`, unitLabel: 'km/h' };
}

export function formatVisibility(meters: number, unit: TemperatureUnit): { value: string; unitLabel: string; note: string } {
  if (unit === 'F') {
    const miles = meters / 1609.34;
    const formatted = miles >= 10 ? `${Math.round(miles)}` : miles.toFixed(1);
    const note = miles >= 6 ? 'Clear horizon' : miles >= 2 ? 'Moderate haze' : 'Low visibility';
    return { value: formatted, unitLabel: 'mi', note };
  }
  const km = meters / 1000;
  const formatted = km >= 10 ? `${Math.round(km)}` : km.toFixed(1);
  const note = km >= 10 ? 'Clear horizon' : km >= 4 ? 'Moderate haze' : 'Low visibility';
  return { value: formatted, unitLabel: 'km', note };
}

export function getCompassDirection(deg: number): { cardinal: string; full: string } {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = [
    { cardinal: 'N', full: 'North' },
    { cardinal: 'NNE', full: 'North-Northeast' },
    { cardinal: 'NE', full: 'Northeast' },
    { cardinal: 'ENE', full: 'East-Northeast' },
    { cardinal: 'E', full: 'East' },
    { cardinal: 'ESE', full: 'East-Southeast' },
    { cardinal: 'SE', full: 'Southeast' },
    { cardinal: 'SSE', full: 'South-Southeast' },
    { cardinal: 'S', full: 'South' },
    { cardinal: 'SSW', full: 'South-Southwest' },
    { cardinal: 'SW', full: 'Southwest' },
    { cardinal: 'WSW', full: 'West-Southwest' },
    { cardinal: 'W', full: 'West' },
    { cardinal: 'WNW', full: 'West-Northwest' },
    { cardinal: 'NW', full: 'Northwest' },
    { cardinal: 'NNW', full: 'North-Northwest' },
  ];
  const index = Math.round(normalized / 22.5) % 16;
  return dirs[index];
}

export function getUvCategory(uv: number): { label: string; advice: string; tone: 'low' | 'moderate' | 'high' | 'very-high' } {
  if (uv < 3) return { label: 'Low', advice: 'Minimal sun protection needed', tone: 'low' };
  if (uv < 6) return { label: 'Moderate', advice: 'Sunglasses & SPF 30+ midday', tone: 'moderate' };
  if (uv < 8) return { label: 'High', advice: 'Seek shade around solar noon', tone: 'high' };
  if (uv < 11) return { label: 'Very High', advice: 'Extra sun protection required', tone: 'very-high' };
  return { label: 'Extreme', advice: 'Avoid direct midday exposure', tone: 'very-high' };
}

export function getHumidityNote(humidity: number): string {
  if (humidity < 30) return 'Dry air';
  if (humidity <= 60) return 'Comfortable';
  if (humidity <= 75) return 'Moderately humid';
  return 'High moisture';
}

export function getPressureNote(hpa: number): string {
  if (hpa < 1005) return 'Low pressure system';
  if (hpa <= 1020) return 'Steady atmospheric pressure';
  return 'High pressure ridge';
}

export function getDewPointNote(dewPointC: number): string {
  if (dewPointC < 10) return 'Crisp and dry';
  if (dewPointC < 16) return 'Comfortable air';
  if (dewPointC < 20) return 'Slightly humid';
  if (dewPointC < 24) return 'Muggy conditions';
  return 'Oppressive humidity';
}

export function getCloudCoverNote(cover: number): string {
  if (cover < 15) return 'Mostly clear sky';
  if (cover < 45) return 'Scattered clouds';
  if (cover < 80) return 'Broken cloud deck';
  return 'Dense overcast cover';
}

export function getAqiCategory(aqi: number): {
  label: string;
  advice: string;
  tone: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'hazardous';
} {
  if (aqi <= 50) {
    return {
      label: 'Good',
      advice: 'Clean air ideal for outdoor activity.',
      tone: 'good',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      advice: 'Acceptable air quality; unusually sensitive groups should pace exertion.',
      tone: 'moderate',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive',
      advice: 'Sensitive individuals should limit prolonged outdoor exertion.',
      tone: 'sensitive',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      advice: 'Everyone may feel effects; consider reducing outdoor activity.',
      tone: 'unhealthy',
    };
  }
  return {
    label: 'Very Unhealthy',
    advice: 'Avoid prolonged outdoor exposure when possible.',
    tone: 'hazardous',
  };
}

export function formatTimeFromIso(iso: string): string {
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (match) {
    const h = Number(match[1]);
    const m = match[2];
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${m} ${period}`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatHourLabel(iso: string, isCurrentHour: boolean): string {
  if (isCurrentHour) return 'Now';
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (match) {
    const h = Number(match[1]);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12} ${period}`;
  }
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: 'numeric' });
}

export function getLocationNowDate(utcOffsetSeconds: number): Date {
  const nowUtcMs = Date.now() + new Date().getTimezoneOffset() * 60000;
  return new Date(nowUtcMs + utcOffsetSeconds * 1000);
}
