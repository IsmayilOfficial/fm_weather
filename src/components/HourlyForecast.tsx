import { ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { HourlyPoint, TemperatureUnit } from '../types/weather';
import { convertTemp, formatTemp } from '../utils/temperature';
import { WeatherIcon } from './WeatherIcon';

interface HourlyForecastProps {
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
}

export function HourlyForecast({ hourly, unit }: HourlyForecastProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    if (hourly.length < 2) return null;

    const temps = hourly.map((h) => convertTemp(h.tempC, unit));
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const span = Math.max(max - min, 2);

    const width = 760;
    const height = 112;
    const padX = 22;
    const padTop = 26;
    const padBottom = 22;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;

    const points = temps.map((t, i) => {
      const x = padX + (i / (temps.length - 1)) * usableW;
      const y = padTop + (1 - (t - min) / span) * usableH;
      return { x, y, temp: t, item: hourly[i] };
    });

    // Smooth cubic path
    let linePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }

    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

    return {
      width,
      height,
      points,
      linePath,
      areaPath,
      minTempC: Math.min(...hourly.map((h) => h.tempC)),
      maxTempC: Math.max(...hourly.map((h) => h.tempC)),
    };
  }, [hourly, unit]);

  if (hourly.length === 0) {
    return (
      <section className="glass-card section-card" aria-label="Hourly forecast">
        <div className="section-header">
          <h2 className="section-title">24-Hour Forecast</h2>
        </div>
        <p className="empty-copy">Hourly forecast data is unavailable for this location.</p>
      </section>
    );
  }

  function scrollByOffset(delta: number) {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }

  const activeIdx = hoveredIdx ?? 0;
  const activePoint = chartData?.points[activeIdx];

  return (
    <section className="glass-card section-card" aria-label="24-hour forecast and temperature trend">
      <div className="section-header">
        <div>
          <h2 className="section-title">24-Hour Forecast</h2>
          {chartData && (
            <p className="section-subtitle tabular-nums">
              Next 24h range: {formatTemp(chartData.minTempC, unit)} to {formatTemp(chartData.maxTempC, unit)}
            </p>
          )}
        </div>
        <div className="scroll-controls">
          <button
            type="button"
            className="scroll-btn"
            onClick={() => scrollByOffset(-260)}
            aria-label="Scroll hourly forecast left"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="scroll-btn"
            onClick={() => scrollByOffset(260)}
            aria-label="Scroll hourly forecast right"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {chartData && (
        <div className="trend-chart-wrap">
          <div className="trend-readout tabular-nums">
            <span className="trend-readout-time">{activePoint?.item.hourLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="trend-readout-temp">{Math.round(activePoint?.temp ?? 0)}°{unit}</span>
            <span aria-hidden="true">·</span>
            <span className="trend-readout-cond">{activePoint?.item.condition.label}</span>
          </div>
          <svg
            viewBox={`0 0 ${chartData.width} ${chartData.height}`}
            className="trend-svg"
            preserveAspectRatio="none"
            role="img"
            aria-label="24-hour temperature curve"
          >
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="tempStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--accent-primary)" />
                <stop offset="50%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#A78BFA" />
              </linearGradient>
            </defs>

            <path d={chartData.areaPath} fill="url(#tempAreaGrad)" />
            <path
              d={chartData.linePath}
              fill="none"
              stroke="url(#tempStrokeGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {chartData.points.map((pt, idx) => {
              const showNode = idx === activeIdx || idx % 4 === 0;
              return (
                <g key={pt.item.timeIso}>
                  {showNode && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={idx === activeIdx ? 4.5 : 2.5}
                      fill={idx === activeIdx ? 'var(--accent-primary)' : 'var(--surface-solid)'}
                      stroke="var(--accent-primary)"
                      strokeWidth="2"
                    />
                  )}
                  <rect
                    x={pt.x - 14}
                    y={0}
                    width={28}
                    height={chartData.height}
                    fill="transparent"
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="hourly-strip" ref={scrollRef} onMouseLeave={() => setHoveredIdx(null)}>
        {hourly.map((hour, idx) => {
          const isSelected = hoveredIdx === idx;
          return (
            <button
              key={hour.timeIso}
              type="button"
              className={`hourly-item ${hour.isCurrentHour ? 'is-now' : ''} ${isSelected ? 'is-focused' : ''}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
            >
              <span className="hourly-time tabular-nums">{hour.hourLabel}</span>
              <span className="hourly-icon-wrap">
                <WeatherIcon condition={hour.condition} size={22} />
              </span>
              <span className="hourly-precip tabular-nums">
                {typeof hour.precipitationProb === 'number' && hour.precipitationProb > 0 ? (
                  <>
                    <Droplets size={11} aria-hidden="true" />
                    <span>{hour.precipitationProb}%</span>
                  </>
                ) : (
                  <span className="precip-empty" aria-hidden="true">
                    —
                  </span>
                )}
              </span>
              <span className="hourly-temp tabular-nums">{formatTemp(hour.tempC, unit)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
