import { useCallback, useEffect, useState } from 'react';
import WeatherDetails, { temperature } from './WeatherDetails';

type Coordinates = {
  latitude: number;
  longitude: number;
};

type CurrentWeather = {
  temp: number;
  description?: string;
};

const DEFAULT_COORDS: Coordinates = {
  latitude: 51.5074,
  longitude: -0.1278,
};

function mapWmoToOwmIcon(code: number, isDay: number): string {
  const suffix = isDay ? 'd' : 'n';
  if (code === 0) return `01${suffix}`;
  if (code === 1 || code === 2) return `02${suffix}`;
  if (code === 3) return `04${suffix}`;
  if (code === 45 || code === 48) return `50${suffix}`;
  if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) return `09${suffix}`;
  if (code >= 61 && code <= 67) return `10${suffix}`;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return `13${suffix}`;
  if (code >= 95 && code <= 99) return `11${suffix}`;
  return `03${suffix}`;
}

export default function App() {
  const [location, setLocation] = useState<Coordinates | undefined>(undefined);
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | undefined>(undefined);
  const [dailyTemps, setDailyTemps] = useState<temperature | undefined>(undefined);
  const [weatherIconLink, setWeatherIconLink] = useState<string | undefined>(undefined);
  const [locationNotice, setLocationNotice] = useState<string | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  const getLocation = useCallback(() => {
    setLocationNotice(undefined);
    if (!('geolocation' in navigator)) {
      setLocationNotice('Location is unavailable in this browser. Showing default location.');
      setLocation(DEFAULT_COORDS);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        setLocationNotice('Location permission denied. Showing default location.');
        setLocation(DEFAULT_COORDS);
      },
      { timeout: 6000 }
    );
  }, []);

  useEffect(() => {
    getLocation();
  }, [getLocation]);

  useEffect(() => {
    if (!location) return;

    let cancelled = false;

    async function getWeather(coords: Coordinates) {
      setErrorMessage(undefined);
      const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

      if (apiKey && apiKey.trim().length > 0) {
        try {
          const response = await fetch(
            `https://api.openweathermap.org/data/2.5/onecall?lat=${coords.latitude}&lon=${coords.longitude}&appid=${encodeURIComponent(apiKey.trim())}&units=metric`
          );
          if (response.ok) {
            const weatherResponse = await response.json();
            const { daily, current } = weatherResponse;
            if (!cancelled && current && daily?.[0]) {
              setCurrentWeather({ temp: current.temp });
              setDailyTemps({
                low: daily[0].temp.min,
                high: daily[0].temp.max,
              });
              setWeatherIconLink(
                `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`
              );
              return;
            }
          }
        } catch {
          // Fall through to Open-Meteo when OpenWeather OneCall fails or is unavailable
        }
      }

      try {
        const meteoRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
        );
        if (!meteoRes.ok) {
          throw new Error('Weather request failed');
        }
        const data = await meteoRes.json();
        if (!cancelled) {
          const temp = data.current?.temperature_2m;
          const code = data.current?.weather_code ?? 0;
          const isDay = data.current?.is_day ?? 1;
          const minTemp = data.daily?.temperature_2m_min?.[0] ?? 0;
          const maxTemp = data.daily?.temperature_2m_max?.[0] ?? 0;
          const iconCode = mapWmoToOwmIcon(code, isDay);

          setCurrentWeather({ temp });
          setDailyTemps({ low: minTemp, high: maxTemp });
          setWeatherIconLink(`https://openweathermap.org/img/wn/${iconCode}@2x.png`);
        }
      } catch {
        if (!cancelled) {
          setErrorMessage('Unable to fetch weather data right now.');
        }
      }
    }

    getWeather(location);

    return () => {
      cancelled = true;
    };
  }, [location]);

  return (
    <main className="app-container">
      <p className="current-temp">
        {currentWeather?.temp !== undefined ? `${currentWeather.temp}°C` : 'Loading...'}
      </p>

      {weatherIconLink ? (
        <img className="weather-icon" src={weatherIconLink} alt="Current weather icon" />
      ) : (
        <div className="weather-icon-placeholder" aria-hidden="true">
          {errorMessage ?? 'Fetching weather...'}
        </div>
      )}

      <WeatherDetails temp={dailyTemps || { high: 0, low: 0 }} />

      {locationNotice && (
        <p className="location-note">
          {locationNotice}
          <button type="button" className="retry-button" onClick={getLocation}>
            Retry location
          </button>
        </p>
      )}
    </main>
  );
}
