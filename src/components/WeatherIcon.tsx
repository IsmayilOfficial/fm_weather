import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { WeatherCondition } from '../types/weather';

interface WeatherIconProps {
  condition: WeatherCondition;
  variant?: 'hero' | 'forecast';
  size?: number;
}

export function WeatherIcon({ condition, variant = 'forecast', size = 24 }: WeatherIconProps) {
  if (variant === 'hero') {
    return <HeroWeatherIllustration condition={condition} />;
  }

  const { category, isDay } = condition;
  const strokeWidth = 1.85;

  switch (category) {
    case 'clear':
      return isDay ? (
        <Sun size={size} strokeWidth={strokeWidth} className="icon-sun" aria-hidden="true" />
      ) : (
        <Moon size={size} strokeWidth={strokeWidth} className="icon-moon" aria-hidden="true" />
      );
    case 'partly-cloudy':
      return isDay ? (
        <CloudSun size={size} strokeWidth={strokeWidth} className="icon-partly" aria-hidden="true" />
      ) : (
        <CloudMoon size={size} strokeWidth={strokeWidth} className="icon-moon" aria-hidden="true" />
      );
    case 'cloudy':
      return <Cloud size={size} strokeWidth={strokeWidth} className="icon-cloud" aria-hidden="true" />;
    case 'fog':
      return <CloudFog size={size} strokeWidth={strokeWidth} className="icon-fog" aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle size={size} strokeWidth={strokeWidth} className="icon-rain" aria-hidden="true" />;
    case 'rain':
      return <CloudRain size={size} strokeWidth={strokeWidth} className="icon-rain" aria-hidden="true" />;
    case 'snow':
      return <CloudSnow size={size} strokeWidth={strokeWidth} className="icon-snow" aria-hidden="true" />;
    case 'thunderstorm':
      return <CloudLightning size={size} strokeWidth={strokeWidth} className="icon-storm" aria-hidden="true" />;
    default:
      return <CloudSun size={size} strokeWidth={strokeWidth} className="icon-partly" aria-hidden="true" />;
  }
}

function HeroWeatherIllustration({ condition }: { condition: WeatherCondition }) {
  const { category, isDay } = condition;

  return (
    <div className="hero-illustration" aria-hidden="true">
      <svg viewBox="0 0 200 200" className="hero-svg" fill="none">
        <defs>
          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sunCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
          <linearGradient id="moonCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="60%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="cloudFront" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="cloudBack" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="stormCloud" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#475569" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="rainDrop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Clear Day */}
        {category === 'clear' && isDay && (
          <g>
            <circle cx="100" cy="100" r="76" fill="url(#sunGlow)" className="anim-pulse-soft" />
            <g className="anim-spin-slow" style={{ transformOrigin: '100px 100px' }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const x1 = 100 + Math.cos(angle) * 52;
                const y1 = 100 + Math.sin(angle) * 52;
                const x2 = 100 + Math.cos(angle) * 68;
                const y2 = 100 + Math.sin(angle) * 68;
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#FCD34D"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeOpacity="0.8"
                  />
                );
              })}
            </g>
            <circle cx="100" cy="100" r="39" fill="url(#sunCore)" />
          </g>
        )}

        {/* Clear Night */}
        {category === 'clear' && !isDay && (
          <g>
            <circle cx="100" cy="100" r="66" fill="#6366F1" fillOpacity="0.16" className="anim-pulse-soft" />
            <path
              d="M116 56C95 60 80 79 80 101C80 126 100 146 125 146C134 146 143 143 150 138C141 153 125 162 106 162C76 162 52 138 52 108C52 78 76 54 106 54C109 54 113 55 116 56Z"
              fill="url(#moonCore)"
              className="anim-float-slow"
            />
            <circle cx="148" cy="64" r="3" fill="#E0F2FE" className="anim-twinkle" />
            <circle cx="52" cy="60" r="2.2" fill="#BAE6FD" className="anim-twinkle-delayed" />
            <circle cx="158" cy="104" r="2.5" fill="#E0E7FF" className="anim-twinkle" />
          </g>
        )}

        {/* Partly Cloudy */}
        {category === 'partly-cloudy' && (
          <g>
            {isDay ? (
              <g>
                <circle cx="132" cy="72" r="46" fill="url(#sunGlow)" className="anim-pulse-soft" />
                <circle cx="132" cy="72" r="27" fill="url(#sunCore)" />
              </g>
            ) : (
              <g>
                <circle cx="132" cy="72" r="38" fill="#818CF8" fillOpacity="0.18" />
                <path
                  d="M138 48C125 51 116 62 116 76C116 91 128 103 143 103C149 103 154 101 158 98C152 107 142 113 130 113C112 113 98 99 98 81C98 63 112 49 130 49C133 49 136 49 138 48Z"
                  fill="url(#moonCore)"
                />
              </g>
            )}
            <g className="anim-drift">
              <path
                d="M54 142H144C157.8 142 169 130.8 169 117C169 104.2 159.4 93.7 147 92.2C142.3 75.9 127.3 64 109.5 64C88.2 64 71 81.2 71 102.5C71 103.5 71 104.4 71.1 105.4C69.1 104.8 67 104.5 64.8 104.5C50.5 104.5 39 116 39 130.3C39 137 45.7 142 54 142Z"
                fill="url(#cloudFront)"
              />
            </g>
          </g>
        )}

        {/* Cloudy */}
        {category === 'cloudy' && (
          <g>
            <g className="anim-drift-slow">
              <path
                d="M78 106H152C162.5 106 171 97.5 171 87C171 77.3 163.7 69.3 154.3 68.1C150.7 55.8 139.3 46.8 125.8 46.8C109.7 46.8 96.7 59.8 96.7 75.9C96.7 76.6 96.7 77.4 96.8 78.1C95.3 77.7 93.7 77.4 92 77.4C81.2 77.4 72.5 86.1 72.5 96.9C72.5 102 74.6 106 78 106Z"
                fill="url(#cloudBack)"
              />
            </g>
            <g className="anim-drift">
              <path
                d="M46 146H140C154.9 146 167 133.9 167 119C167 105.1 156.6 93.7 143.1 92.1C138 74.4 121.8 61.5 102.5 61.5C79.5 61.5 60.9 80.1 60.9 103.1C60.9 104.1 61 105.2 61.1 106.2C58.9 105.6 56.6 105.2 54.2 105.2C38.8 105.2 26.3 117.7 26.3 133.1C26.3 140.4 33.4 146 46 146Z"
                fill="url(#cloudFront)"
              />
            </g>
          </g>
        )}

        {/* Fog / Mist */}
        {category === 'fog' && (
          <g>
            <circle cx="100" cy="82" r="32" fill="#E2E8F0" fillOpacity="0.45" className="anim-pulse-soft" />
            <g className="anim-drift">
              <rect x="34" y="88" width="132" height="10" rx="5" fill="#CBD5E1" fillOpacity="0.8" />
              <rect x="48" y="108" width="114" height="10" rx="5" fill="#94A3B8" fillOpacity="0.7" />
              <rect x="28" y="128" width="144" height="10" rx="5" fill="#CBD5E1" fillOpacity="0.6" />
              <rect x="54" y="148" width="92" height="8" rx="4" fill="#94A3B8" fillOpacity="0.5" />
            </g>
          </g>
        )}

        {/* Rain / Drizzle */}
        {(category === 'rain' || category === 'drizzle') && (
          <g>
            <g className="anim-drift-slow">
              <path
                d="M48 122H142C156.4 122 168 110.4 168 96C168 82.6 157.9 71.6 145 70.1C140.1 53.1 124.5 40.7 106 40.7C83.9 40.7 66 58.6 66 80.7C66 81.7 66 82.7 66.1 83.7C64 83.1 61.8 82.8 59.5 82.8C44.7 82.8 32.7 94.8 32.7 109.6C32.7 116.6 39.5 122 48 122Z"
                fill="url(#cloudFront)"
              />
            </g>
            <g className="anim-rain">
              <line x1="68" y1="132" x2="60" y2="162" stroke="url(#rainDrop)" strokeWidth="4" strokeLinecap="round" />
              <line x1="94" y1="136" x2="86" y2="168" stroke="url(#rainDrop)" strokeWidth="4" strokeLinecap="round" />
              <line x1="120" y1="132" x2="112" y2="162" stroke="url(#rainDrop)" strokeWidth="4" strokeLinecap="round" />
              <line x1="144" y1="138" x2="136" y2="166" stroke="url(#rainDrop)" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* Snow */}
        {category === 'snow' && (
          <g>
            <g className="anim-drift-slow">
              <path
                d="M48 120H142C156.4 120 168 108.4 168 94C168 80.6 157.9 69.6 145 68.1C140.1 51.1 124.5 38.7 106 38.7C83.9 38.7 66 56.6 66 78.7C66 79.7 66 80.7 66.1 81.7C64 81.1 61.8 80.8 59.5 80.8C44.7 80.8 32.7 92.8 32.7 107.6C32.7 114.6 39.5 120 48 120Z"
                fill="url(#cloudFront)"
              />
            </g>
            <g className="anim-snow">
              <circle cx="68" cy="142" r="4.5" fill="#E0F2FE" />
              <circle cx="98" cy="156" r="5" fill="#BAE6FD" />
              <circle cx="128" cy="140" r="4.5" fill="#E0F2FE" />
              <circle cx="82" cy="170" r="3.5" fill="#FFFFFF" />
              <circle cx="118" cy="168" r="3.5" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {/* Thunderstorm */}
        {category === 'thunderstorm' && (
          <g>
            <g className="anim-drift-slow">
              <path
                d="M48 120H142C156.4 120 168 108.4 168 94C168 80.6 157.9 69.6 145 68.1C140.1 51.1 124.5 38.7 106 38.7C83.9 38.7 66 56.6 66 78.7C66 79.7 66 80.7 66.1 81.7C64 81.1 61.8 80.8 59.5 80.8C44.7 80.8 32.7 92.8 32.7 107.6C32.7 114.6 39.5 120 48 120Z"
                fill="url(#stormCloud)"
              />
            </g>
            <path
              d="M107 116L89 144H104L96 172L122 138H106L114 116H107Z"
              fill="#FACC15"
              className="anim-lightning"
            />
            <line x1="68" y1="134" x2="61" y2="158" stroke="url(#rainDrop)" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="138" y1="134" x2="131" y2="158" stroke="url(#rainDrop)" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
