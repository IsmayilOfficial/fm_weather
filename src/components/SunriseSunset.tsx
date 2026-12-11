import { Sunrise, Sunset } from 'lucide-react';
import { formatTimeFromIso, getLocationNowDate } from '../utils/temperature';

interface SunriseSunsetProps {
  sunriseIso?: string;
  sunsetIso?: string;
  utcOffsetSeconds: number;
}

function parseLocalMinutes(iso?: string): number | null {
  if (!iso) return null;
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export function SunriseSunset({ sunriseIso, sunsetIso, utcOffsetSeconds }: SunriseSunsetProps) {
  const sunriseMins = parseLocalMinutes(sunriseIso);
  const sunsetMins = parseLocalMinutes(sunsetIso);

  if (sunriseMins === null || sunsetMins === null || !sunriseIso || !sunsetIso) {
    return null;
  }

  const localNow = getLocationNowDate(utcOffsetSeconds);
  const nowMins = localNow.getHours() * 60 + localNow.getMinutes();

  const daylightTotal = Math.max(sunsetMins - sunriseMins, 1);
  const isDaytime = nowMins >= sunriseMins && nowMins <= sunsetMins;
  const rawProgress = (nowMins - sunriseMins) / daylightTotal;
  const clampedProgress = Math.min(Math.max(rawProgress, 0), 1);

  // Semicircle arc math: center (140, 118), radius 96, angle from PI (left) to 0 (right)
  const cx = 140;
  const cy = 118;
  const r = 96;
  const theta = Math.PI * (1 - clampedProgress);
  const sunX = cx + r * Math.cos(theta);
  const sunY = cy - r * Math.sin(theta);

  const startX = cx - r;
  const endX = cx + r;

  const statusNote = isDaytime
    ? `${formatDuration(sunsetMins - nowMins)} of daylight remaining`
    : nowMins < sunriseMins
      ? `Sunrise in ${formatDuration(sunriseMins - nowMins)}`
      : 'Sun has set below the horizon';

  return (
    <section className="glass-card section-card solar-card" aria-label="Sunrise and sunset">
      <div className="section-header">
        <div>
          <h2 className="section-title">Solar Path</h2>
          <p className="section-subtitle">{statusNote}</p>
        </div>
        <span className="solar-duration tabular-nums">
          Daylight {formatDuration(daylightTotal)}
        </span>
      </div>

      <div className="solar-arc-wrap">
        <svg viewBox="0 0 280 140" className="solar-svg" role="img" aria-label="Sun position along horizon">
          <defs>
            <linearGradient id="solarArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
            <radialGradient id="solarDotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Horizon line */}
          <line
            x1="20"
            y1={cy}
            x2="260"
            y2={cy}
            stroke="var(--border-subtle)"
            strokeWidth="1.5"
          />

          {/* Full trajectory arc */}
          <path
            d={`M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />

          {/* Elapsed daylight arc */}
          {clampedProgress > 0 && (
            <path
              d={`M ${startX} ${cy} A ${r} ${r} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
              fill="none"
              stroke="url(#solarArcGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* Horizon endpoints */}
          <circle cx={startX} cy={cy} r="3.5" fill="#F59E0B" />
          <circle cx={endX} cy={cy} r="3.5" fill="#FB7185" />

          {/* Active sun position */}
          {isDaytime && (
            <g>
              <circle cx={sunX} cy={sunY} r="15" fill="url(#solarDotGlow)" />
              <circle cx={sunX} cy={sunY} r="6" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2" />
            </g>
          )}
        </svg>
      </div>

      <div className="solar-times-row">
        <div className="solar-time-item">
          <div className="solar-time-label">
            <Sunrise size={15} className="solar-rise-icon" aria-hidden="true" />
            <span>Sunrise</span>
          </div>
          <span className="solar-time-value tabular-nums">{formatTimeFromIso(sunriseIso)}</span>
        </div>

        <div className="solar-time-item solar-time-right">
          <div className="solar-time-label">
            <Sunset size={15} className="solar-set-icon" aria-hidden="true" />
            <span>Sunset</span>
          </div>
          <span className="solar-time-value tabular-nums">{formatTimeFromIso(sunsetIso)}</span>
        </div>
      </div>
    </section>
  );
}
