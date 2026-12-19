import { Cloud, Compass, Droplets, Eye, Gauge, Sun, Thermometer, Wind } from 'lucide-react';
import { CurrentConditions, TemperatureUnit } from '../types/weather';
import {
  formatTemp,
  formatVisibility,
  formatWindSpeed,
  getCloudCoverNote,
  getCompassDirection,
  getDewPointNote,
  getHumidityNote,
  getPressureNote,
  getUvCategory,
} from '../utils/temperature';

interface WeatherMetricsProps {
  current: CurrentConditions;
  unit: TemperatureUnit;
}

export function WeatherMetrics({ current, unit }: WeatherMetricsProps) {
  const hasFeelsLike = typeof current.feelsLikeC === 'number';
  const hasHumidity = typeof current.humidity === 'number';
  const hasWind = typeof current.windSpeedMs === 'number';
  const hasUv = typeof current.uvIndex === 'number';
  const hasPressure = typeof current.pressureHpa === 'number';
  const hasVisibility = typeof current.visibilityMeters === 'number';
  const hasDewPoint = typeof current.dewPointC === 'number';
  const hasCloudCover = typeof current.cloudCover === 'number';

  const hasAnyMetric =
    hasFeelsLike ||
    hasHumidity ||
    hasWind ||
    hasUv ||
    hasPressure ||
    hasVisibility ||
    hasDewPoint ||
    hasCloudCover;

  if (!hasAnyMetric) return null;

  const windFormatted = hasWind ? formatWindSpeed(current.windSpeedMs!, unit) : null;
  const windDir =
    typeof current.windDirectionDeg === 'number'
      ? getCompassDirection(current.windDirectionDeg)
      : null;
  const uvMeta = hasUv ? getUvCategory(current.uvIndex!) : null;
  const visMeta = hasVisibility ? formatVisibility(current.visibilityMeters!, unit) : null;

  const feelsDiff = hasFeelsLike ? Math.round(current.feelsLikeC! - current.tempC) : 0;
  const feelsNote =
    Math.abs(feelsDiff) <= 1
      ? 'Matches actual temperature'
      : feelsDiff > 1
        ? 'Feels warmer due to humidity or sun'
        : 'Feels cooler with wind chill';

  return (
    <section aria-label="Atmospheric metrics" className="metrics-section">
      <div className="metrics-grid">
        {hasFeelsLike && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Thermometer size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Feels Like</span>
            </div>
            <div className="metric-value tabular-nums">{formatTemp(current.feelsLikeC!, unit)}</div>
            <p className="metric-note">{feelsNote}</p>
          </article>
        )}

        {hasHumidity && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Droplets size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Humidity</span>
            </div>
            <div className="metric-value tabular-nums">
              {Math.round(current.humidity!)}
              <span className="metric-unit">%</span>
            </div>
            <div className="metric-bar-track" aria-hidden="true">
              <div
                className="metric-bar-fill humidity-fill"
                style={{ width: `${Math.min(Math.max(current.humidity!, 0), 100)}%` }}
              />
            </div>
            <p className="metric-note">{getHumidityNote(current.humidity!)}</p>
          </article>
        )}

        {hasWind && windFormatted && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Wind size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Wind</span>
            </div>
            <div className="metric-wind-body">
              <div>
                <div className="metric-value tabular-nums">
                  {windFormatted.value}
                  <span className="metric-unit"> {windFormatted.unitLabel}</span>
                </div>
                <p className="metric-note tabular-nums">
                  {windDir
                    ? `From ${windDir.cardinal} (${Math.round(current.windDirectionDeg!)}°)`
                    : 'Wind speed'}
                </p>
              </div>
              {typeof current.windDirectionDeg === 'number' && (
                <div className="compass-ring" aria-hidden="true">
                  <span className="compass-n">N</span>
                  <Compass
                    size={16}
                    className="compass-center-dot"
                    style={{ opacity: 0.25 }}
                  />
                  <div
                    className="compass-needle"
                    style={{ transform: `rotate(${current.windDirectionDeg}deg)` }}
                  >
                    <span className="compass-needle-tip" />
                  </div>
                </div>
              )}
            </div>
          </article>
        )}

        {hasUv && uvMeta && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Sun size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">UV Index</span>
            </div>
            <div className="metric-value-inline">
              <span className="metric-value tabular-nums">{current.uvIndex!.toFixed(1)}</span>
              <span className={`uv-tone uv-tone-${uvMeta.tone}`}>{uvMeta.label}</span>
            </div>
            <div className="uv-spectrum-track" aria-hidden="true">
              <span
                className="uv-spectrum-marker"
                style={{ left: `${Math.min((current.uvIndex! / 11) * 100, 100)}%` }}
              />
            </div>
            <p className="metric-note">{uvMeta.advice}</p>
          </article>
        )}

        {hasPressure && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Gauge size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Pressure</span>
            </div>
            <div className="metric-value tabular-nums">
              {Math.round(current.pressureHpa!)}
              <span className="metric-unit"> hPa</span>
            </div>
            <div className="metric-bar-track" aria-hidden="true">
              <div
                className="metric-bar-fill pressure-fill"
                style={{
                  width: `${Math.min(Math.max(((current.pressureHpa! - 970) / 80) * 100, 8), 100)}%`,
                }}
              />
            </div>
            <p className="metric-note">{getPressureNote(current.pressureHpa!)}</p>
          </article>
        )}

        {hasVisibility && visMeta && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Eye size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Visibility</span>
            </div>
            <div className="metric-value tabular-nums">
              {visMeta.value}
              <span className="metric-unit"> {visMeta.unitLabel}</span>
            </div>
            <p className="metric-note">{visMeta.note}</p>
          </article>
        )}

        {hasDewPoint && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Droplets size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Dew Point</span>
            </div>
            <div className="metric-value tabular-nums">
              {formatTemp(current.dewPointC!, unit)}
            </div>
            <p className="metric-note">{getDewPointNote(current.dewPointC!)}</p>
          </article>
        )}

        {hasCloudCover && (
          <article className="glass-card metric-card">
            <div className="metric-head">
              <Cloud size={15} className="metric-icon" aria-hidden="true" />
              <span className="metric-label">Cloud Cover</span>
            </div>
            <div className="metric-value tabular-nums">
              {Math.round(current.cloudCover!)}
              <span className="metric-unit">%</span>
            </div>
            <div className="metric-bar-track" aria-hidden="true">
              <div
                className="metric-bar-fill cloud-fill"
                style={{ width: `${Math.min(Math.max(current.cloudCover!, 0), 100)}%` }}
              />
            </div>
            <p className="metric-note">{getCloudCoverNote(current.cloudCover!)}</p>
          </article>
        )}
      </div>
    </section>
  );
}
