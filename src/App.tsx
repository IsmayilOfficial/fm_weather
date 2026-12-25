import { Info, LocateFixed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AirQualityCard } from './components/AirQualityCard';
import { AiWeatherSummary } from './components/AiWeatherSummary';
import { ErrorState } from './components/ErrorState';
import { Header } from './components/Header';
import { HourlyForecast } from './components/HourlyForecast';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { SunriseSunset } from './components/SunriseSunset';
import { WeatherAlertBanner } from './components/WeatherAlertBanner';
import { WeatherHero } from './components/WeatherHero';
import { WeatherMetrics } from './components/WeatherMetrics';
import { WeatherRadarModal } from './components/WeatherRadarModal';
import { WeeklyForecast } from './components/WeeklyForecast';
import { useFavorites } from './hooks/useFavorites';
import { useTheme } from './hooks/useTheme';
import { useWeather } from './hooks/useWeather';
import { TemperatureUnit } from './types/weather';

const UNIT_STORAGE_KEY = 'aurora_weather_unit';

function getInitialUnit(): TemperatureUnit {
  try {
    const saved = localStorage.getItem(UNIT_STORAGE_KEY);
    if (saved === 'C' || saved === 'F') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'C';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [unit, setUnit] = useState<TemperatureUnit>(getInitialUnit);
  const [isRadarOpen, setIsRadarOpen] = useState(false);
  const { favorites, isFavorite, removeFavorite, toggleFavorite } = useFavorites();

  const {
    weather,
    isLoading,
    isRefreshing,
    isLocating,
    error,
    geoNotice,
    locateAndLoad,
    selectCity,
    refreshWeather,
  } = useWeather();

  useEffect(() => {
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, unit);
    } catch {
      // Ignore storage errors
    }
  }, [unit]);

  const atmosphereDataAttr = weather?.current.condition.category ?? 'clear';
  const isDayAttr = weather ? (weather.current.condition.isDay ? 'day' : 'night') : 'day';

  return (
    <div className="aurora-shell" data-condition={atmosphereDataAttr} data-time={isDayAttr}>
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-orb orb-one" />
        <div className="ambient-orb orb-two" />
      </div>

      <Header
        currentLocation={weather?.location}
        favorites={favorites}
        isCurrentSaved={isFavorite(weather?.location)}
        onToggleFavorite={toggleFavorite}
        onRemoveFavorite={removeFavorite}
        unit={unit}
        onUnitChange={setUnit}
        theme={theme}
        onToggleTheme={toggleTheme}
        onUseGps={locateAndLoad}
        onRefresh={refreshWeather}
        onOpenRadar={() => setIsRadarOpen(true)}
        onSelectCity={selectCity}
        isLocating={isLocating}
        isRefreshing={isRefreshing}
        hasWeather={Boolean(weather)}
      />

      <main className="aurora-main">
        {geoNotice && (
          <div className="notice-banner" role="status">
            <div className="notice-content">
              <Info size={16} className="notice-icon" aria-hidden="true" />
              <span>{geoNotice}</span>
            </div>
            <button
              type="button"
              className="notice-action"
              onClick={locateAndLoad}
              disabled={isLocating}
            >
              <LocateFixed size={14} aria-hidden="true" />
              <span>Retry GPS</span>
            </button>
          </div>
        )}

        {isLoading && !weather ? (
          <LoadingSkeleton />
        ) : error && !weather ? (
          <ErrorState message={error} onRetry={refreshWeather} onUseGps={locateAndLoad} />
        ) : weather ? (
          <div className="dashboard-flow">
            {error && (
              <div className="notice-banner" role="alert">
                <div className="notice-content">
                  <Info size={16} className="notice-icon" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                <button type="button" className="notice-action" onClick={refreshWeather}>
                  <span>Retry</span>
                </button>
              </div>
            )}

            {weather.alerts && weather.alerts.length > 0 && (
              <WeatherAlertBanner
                alerts={weather.alerts}
                locationKey={`${weather.location.latitude.toFixed(2)}_${weather.location.longitude.toFixed(2)}`}
              />
            )}

            <WeatherHero
              weather={weather}
              unit={unit}
              isFavorite={isFavorite(weather.location)}
              onToggleFavorite={toggleFavorite}
              onOpenRadar={() => setIsRadarOpen(true)}
            />

            <HourlyForecast hourly={weather.hourly} unit={unit} />

            <div className="dashboard-columns">
              <div className="col-primary">
                <WeeklyForecast
                  daily={weather.daily}
                  currentTempC={weather.current.tempC}
                  unit={unit}
                />
                <AiWeatherSummary weather={weather} />
              </div>

              <div className="col-secondary">
                <WeatherMetrics current={weather.current} unit={unit} />
                <AirQualityCard airQuality={weather.airQuality} />
                <SunriseSunset
                  sunriseIso={weather.today.sunriseIso}
                  sunsetIso={weather.today.sunsetIso}
                  utcOffsetSeconds={weather.location.utcOffsetSeconds}
                />
              </div>
            </div>

            <footer className="aurora-footer">
              <span>Aurora Weather</span>
              <span aria-hidden="true">·</span>
              <span>
                Source: {weather.source === 'openweather' ? 'OpenWeather' : 'Open-Meteo'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Updated{' '}
                {new Date(weather.fetchedAt).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
              <span aria-hidden="true">·</span>
              <span>Auto-updates every 15 min</span>
            </footer>
          </div>
        ) : null}
      </main>

      {weather && (
        <WeatherRadarModal
          isOpen={isRadarOpen}
          onClose={() => setIsRadarOpen(false)}
          location={weather.location}
          currentTempC={weather.current.tempC}
          favorites={favorites}
          onSelectCity={selectCity}
          theme={theme}
          unit={unit}
        />
      )}
    </div>
  );
}
