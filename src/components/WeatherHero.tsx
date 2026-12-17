import { ArrowDown, ArrowUp, Bookmark, MapPin, Navigation, Radar } from 'lucide-react';
import { LocationInfo, TemperatureUnit, WeatherBundle } from '../types/weather';
import { formatTemp, getLocationNowDate } from '../utils/temperature';
import { getHeroAtmosphereClass } from '../utils/weatherConditions';
import { WeatherIcon } from './WeatherIcon';

interface WeatherHeroProps {
  weather: WeatherBundle;
  unit: TemperatureUnit;
  isFavorite: boolean;
  onToggleFavorite: (location: LocationInfo) => void;
  onOpenRadar: () => void;
}

export function WeatherHero({
  weather,
  unit,
  isFavorite,
  onToggleFavorite,
  onOpenRadar,
}: WeatherHeroProps) {
  const { location, current, today } = weather;
  const atmosphereClass = getHeroAtmosphereClass(current.condition);
  const localNow = getLocationNowDate(location.utcOffsetSeconds);

  const formattedDate = localNow.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = localNow.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const subtitleParts = [location.region, location.country].filter(Boolean).join(', ');

  return (
    <section className={`hero-card ${atmosphereClass}`} aria-label="Current weather overview">
      <div className="hero-ambient-layer" aria-hidden="true" />
      <div className="hero-grid">
        <div className="hero-main">
          <div className="hero-location-block">
            <div className="hero-location-row">
              {location.isCurrentGps ? (
                <Navigation size={15} className="hero-pin-icon" aria-hidden="true" />
              ) : (
                <MapPin size={15} className="hero-pin-icon" aria-hidden="true" />
              )}
              <h1 className="hero-city">{location.name}</h1>
              <button
                type="button"
                className={`hero-favorite-btn ${isFavorite ? 'is-saved' : ''}`}
                onClick={() => onToggleFavorite(location)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? `Remove ${location.name} from favorites`
                    : `Save ${location.name} to favorites`
                }
                title={isFavorite ? 'Saved in favorites' : 'Save to favorites'}
              >
                <Bookmark
                  size={16}
                  fill={isFavorite ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>
            <div className="hero-meta-line">
              {subtitleParts && (
                <>
                  <span>{subtitleParts}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formattedTime}</span>
            </div>
          </div>

          <div className="hero-temp-row">
            <span key={`${Math.round(current.tempC)}-${unit}`} className="hero-temp tabular-nums">
              {formatTemp(current.tempC, unit)}
            </span>
            <div className="hero-condition-stack">
              <p className="hero-condition-title">{current.condition.label}</p>
              <p className="hero-condition-desc">{current.condition.description}</p>
            </div>
          </div>

          <div className="hero-extremes">
            <span className="hero-extreme-item tabular-nums">
              <ArrowUp size={15} className="extreme-high-icon" aria-hidden="true" />
              <span>High {formatTemp(today.highC, unit)}</span>
            </span>
            <span className="hero-dot" aria-hidden="true">
              ·
            </span>
            <span className="hero-extreme-item tabular-nums">
              <ArrowDown size={15} className="extreme-low-icon" aria-hidden="true" />
              <span>Low {formatTemp(today.lowC, unit)}</span>
            </span>
            {typeof current.feelsLikeC === 'number' && (
              <>
                <span className="hero-dot" aria-hidden="true">
                  ·
                </span>
                <span className="hero-extreme-item tabular-nums">
                  Feels like {formatTemp(current.feelsLikeC, unit)}
                </span>
              </>
            )}
          </div>

          <div className="hero-actions-row">
            <button type="button" className="hero-radar-btn" onClick={onOpenRadar}>
              <Radar size={15} aria-hidden="true" />
              <span>Interactive Radar &amp; Wind Map</span>
            </button>
          </div>
        </div>

        <div className="hero-visual">
          <WeatherIcon condition={current.condition} variant="hero" />
        </div>
      </div>
    </section>
  );
}
