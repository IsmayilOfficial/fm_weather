import { ChevronDown, Droplets } from 'lucide-react';
import { useState } from 'react';
import { DailyForecastItem, TemperatureUnit } from '../types/weather';
import { formatTemp, formatWindSpeed } from '../utils/temperature';
import { WeatherIcon } from './WeatherIcon';

interface WeeklyForecastProps {
  daily: DailyForecastItem[];
  currentTempC: number;
  unit: TemperatureUnit;
}

export function WeeklyForecast({ daily, currentTempC, unit }: WeeklyForecastProps) {
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  if (daily.length === 0) {
    return (
      <section className="glass-card section-card" aria-label="7-day forecast">
        <div className="section-header">
          <h2 className="section-title">7-Day Outlook</h2>
        </div>
        <p className="empty-copy">Multi-day forecast data is unavailable for this location.</p>
      </section>
    );
  }

  const weekMin = Math.min(...daily.map((d) => d.lowC));
  const weekMax = Math.max(...daily.map((d) => d.highC));
  const totalSpan = Math.max(weekMax - weekMin, 1);

  return (
    <section className="glass-card section-card" aria-label="7-day forecast">
      <div className="section-header">
        <div>
          <h2 className="section-title">7-Day Outlook</h2>
          <p className="section-subtitle">Select any day for wind, UV, and precipitation details</p>
        </div>
      </div>

      <div className="weekly-list">
        {daily.map((day, idx) => {
          const leftPct = ((day.lowC - weekMin) / totalSpan) * 100;
          const widthPct = Math.max(((day.highC - day.lowC) / totalSpan) * 100, 6);
          const clampedCurrentPct = Math.min(
            Math.max(((currentTempC - weekMin) / totalSpan) * 100, leftPct),
            leftPct + widthPct
          );
          const isExpanded = expandedDate === day.dateIso;
          const wind =
            typeof day.windSpeedMaxMs === 'number' ? formatWindSpeed(day.windSpeedMaxMs, unit) : null;

          return (
            <div key={day.dateIso} className={`weekly-row-wrap ${isExpanded ? 'is-expanded' : ''}`}>
              <button
                type="button"
                className="weekly-row"
                onClick={() => setExpandedDate(isExpanded ? null : day.dateIso)}
                aria-expanded={isExpanded}
              >
                <div className="weekly-day-col">
                  <span className="weekly-day-name">{day.dayName}</span>
                  <span className="weekly-day-date">{day.shortDate}</span>
                </div>

                <div className="weekly-icon-col">
                  <WeatherIcon condition={day.condition} size={20} />
                  {typeof day.precipitationProbMax === 'number' && day.precipitationProbMax > 0 && (
                    <span className="weekly-precip tabular-nums">
                      <Droplets size={11} aria-hidden="true" />
                      {day.precipitationProbMax}%
                    </span>
                  )}
                </div>

                <div className="weekly-range-col">
                  <span className="weekly-low tabular-nums">{formatTemp(day.lowC, unit)}</span>
                  <div className="range-track" aria-hidden="true">
                    <div
                      className="range-fill"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                    />
                    {idx === 0 && (
                      <span
                        className="range-current-dot"
                        style={{ left: `${clampedCurrentPct}%` }}
                      />
                    )}
                  </div>
                  <span className="weekly-high tabular-nums">{formatTemp(day.highC, unit)}</span>
                </div>

                <ChevronDown
                  size={15}
                  className={`weekly-chevron ${isExpanded ? 'is-rotated' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {isExpanded && (
                <div className="weekly-detail-panel">
                  <span className="weekly-detail-cond">{day.condition.description}</span>
                  <div className="weekly-detail-stats tabular-nums">
                    {typeof day.precipitationProbMax === 'number' && (
                      <span>Rain chance: {day.precipitationProbMax}%</span>
                    )}
                    {wind && (
                      <span>
                        Max wind: {wind.value} {wind.unitLabel}
                      </span>
                    )}
                    {typeof day.uvIndexMax === 'number' && (
                      <span>Peak UV: {day.uvIndexMax.toFixed(1)}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
