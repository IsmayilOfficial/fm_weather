import { WeatherCategory, WeatherCondition } from '../types/weather';

const WMO_LABELS: Record<number, { label: string; description: string; category: WeatherCategory }> = {
  0: { label: 'Clear Sky', description: 'Unobstructed sky with crisp visibility', category: 'clear' },
  1: { label: 'Mainly Clear', description: 'Mostly bright skies with light scattered clouds', category: 'partly-cloudy' },
  2: { label: 'Partly Cloudy', description: 'Balanced sunshine and drifting cloud cover', category: 'partly-cloudy' },
  3: { label: 'Overcast', description: 'Continuous high cloud deck filtering daylight', category: 'cloudy' },
  45: { label: 'Fog', description: 'Low-lying mist softening distant horizons', category: 'fog' },
  48: { label: 'Rime Fog', description: 'Dense freezing mist with reduced visibility', category: 'fog' },
  51: { label: 'Light Drizzle', description: 'Fine misty precipitation in mild air', category: 'drizzle' },
  53: { label: 'Drizzle', description: 'Steady light drizzle across the area', category: 'drizzle' },
  55: { label: 'Dense Drizzle', description: 'Persistent fine rain lowering visibility', category: 'drizzle' },
  56: { label: 'Freezing Drizzle', description: 'Light supercooled drizzle on cool surfaces', category: 'drizzle' },
  57: { label: 'Heavy Freezing Drizzle', description: 'Dense freezing drizzle with icy buildup', category: 'drizzle' },
  61: { label: 'Light Rain', description: 'Gentle rainfall moving steadily overhead', category: 'rain' },
  63: { label: 'Moderate Rain', description: 'Steady rain showers and cool breezes', category: 'rain' },
  65: { label: 'Heavy Rain', description: 'Sustained downpour with overcast skies', category: 'rain' },
  66: { label: 'Freezing Rain', description: 'Cold rain freezing on contact', category: 'rain' },
  67: { label: 'Heavy Freezing Rain', description: 'Intense icy rainfall across surfaces', category: 'rain' },
  71: { label: 'Light Snow', description: 'Soft snow flurries drifting through calm air', category: 'snow' },
  73: { label: 'Moderate Snow', description: 'Steady snowfall blanketing the horizon', category: 'snow' },
  75: { label: 'Heavy Snow', description: 'Dense snow showers reducing visibility', category: 'snow' },
  77: { label: 'Snow Grains', description: 'Fine crisp ice grains under winter clouds', category: 'snow' },
  80: { label: 'Light Showers', description: 'Brief passing rain showers', category: 'rain' },
  81: { label: 'Rain Showers', description: 'Periodic bursts of rainfall and breaks in clouds', category: 'rain' },
  82: { label: 'Violent Showers', description: 'Heavy convective rain squalls', category: 'rain' },
  85: { label: 'Light Snow Showers', description: 'Brief passing snow flurries', category: 'snow' },
  86: { label: 'Heavy Snow Showers', description: 'Intense bursts of snowfall', category: 'snow' },
  95: { label: 'Thunderstorm', description: 'Electrical storm activity with gusty winds', category: 'thunderstorm' },
  96: { label: 'Thunderstorm & Hail', description: 'Storm cells producing hail and rain', category: 'thunderstorm' },
  99: { label: 'Severe Thunderstorm', description: 'Strong storm system with heavy hail', category: 'thunderstorm' },
};

export function mapWmoCondition(code: number, isDay: boolean): WeatherCondition {
  const entry = WMO_LABELS[code] ?? {
    label: 'Variable Skies',
    description: 'Changing atmospheric conditions',
    category: 'partly-cloudy' as WeatherCategory,
  };
  return {
    code,
    label: isDay && code === 0 ? 'Sunny & Clear' : !isDay && code === 0 ? 'Clear Night' : entry.label,
    description: !isDay && code === 0 ? 'Calm starlit sky with clear visibility' : entry.description,
    category: entry.category,
    isDay,
  };
}

export function mapOwmCondition(id: number, main: string, description: string, icon: string): WeatherCondition {
  const isDay = !icon.endsWith('n');
  let category: WeatherCategory = 'partly-cloudy';
  if (id >= 200 && id < 300) category = 'thunderstorm';
  else if (id >= 300 && id < 400) category = 'drizzle';
  else if (id >= 500 && id < 600) category = 'rain';
  else if (id >= 600 && id < 700) category = 'snow';
  else if (id >= 700 && id < 800) category = 'fog';
  else if (id === 800) category = 'clear';
  else if (id === 801 || id === 802) category = 'partly-cloudy';
  else category = 'cloudy';

  const formattedLabel = main || 'Clear';
  const formattedDescription = description
    ? description.charAt(0).toUpperCase() + description.slice(1)
    : formattedLabel;

  return {
    code: id,
    label: formattedLabel,
    description: formattedDescription,
    category,
    isDay,
    owmIcon: icon,
  };
}

export function getHeroAtmosphereClass(condition?: WeatherCondition): string {
  if (!condition) return 'atmosphere-clear-day';
  if (condition.category === 'clear') {
    return condition.isDay ? 'atmosphere-clear-day' : 'atmosphere-clear-night';
  }
  if (condition.category === 'partly-cloudy') {
    return condition.isDay ? 'atmosphere-partly-day' : 'atmosphere-clear-night';
  }
  if (condition.category === 'rain' || condition.category === 'drizzle') {
    return 'atmosphere-rain';
  }
  if (condition.category === 'thunderstorm') {
    return 'atmosphere-storm';
  }
  if (condition.category === 'snow') {
    return 'atmosphere-snow';
  }
  if (condition.category === 'fog') {
    return 'atmosphere-fog';
  }
  return 'atmosphere-cloudy';
}
