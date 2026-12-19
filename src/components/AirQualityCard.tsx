import { Wind } from 'lucide-react';
import { AirQualityData } from '../types/weather';
import { getAqiCategory } from '../utils/temperature';

interface AirQualityCardProps {
  airQuality?: AirQualityData;
}

interface PollutantItem {
  label: string;
  symbol: string;
  value: number;
  unit: string;
  digits: number;
}

export function AirQualityCard({ airQuality }: AirQualityCardProps) {
  if (!airQuality) return null;

  const primaryScore =
    typeof airQuality.usAqi === 'number'
      ? { value: airQuality.usAqi, scaleLabel: 'US AQI' }
      : typeof airQuality.europeanAqi === 'number'
        ? { value: airQuality.europeanAqi, scaleLabel: 'EU AQI' }
        : null;

  const pollutants: PollutantItem[] = [];
  if (typeof airQuality.pm25 === 'number') {
    pollutants.push({ label: 'Fine Dust', symbol: 'PM2.5', value: airQuality.pm25, unit: 'µg/m³', digits: 1 });
  }
  if (typeof airQuality.pm10 === 'number') {
    pollutants.push({ label: 'Coarse Dust', symbol: 'PM10', value: airQuality.pm10, unit: 'µg/m³', digits: 1 });
  }
  if (typeof airQuality.ozone === 'number') {
    pollutants.push({ label: 'Ozone', symbol: 'O₃', value: airQuality.ozone, unit: 'µg/m³', digits: 0 });
  }
  if (typeof airQuality.nitrogenDioxide === 'number') {
    pollutants.push({ label: 'Nitrogen Dioxide', symbol: 'NO₂', value: airQuality.nitrogenDioxide, unit: 'µg/m³', digits: 1 });
  }
  if (typeof airQuality.sulphurDioxide === 'number') {
    pollutants.push({ label: 'Sulfur Dioxide', symbol: 'SO₂', value: airQuality.sulphurDioxide, unit: 'µg/m³', digits: 1 });
  }
  if (typeof airQuality.carbonMonoxide === 'number') {
    pollutants.push({ label: 'Carbon Monoxide', symbol: 'CO', value: airQuality.carbonMonoxide, unit: 'µg/m³', digits: 0 });
  }

  if (!primaryScore && pollutants.length === 0) return null;

  const category = primaryScore ? getAqiCategory(primaryScore.value) : null;
  const markerPct = primaryScore
    ? Math.min(Math.max((primaryScore.value / 250) * 100, 2), 98)
    : 0;

  return (
    <section className="glass-card section-card aqi-card" aria-label="Air quality index">
      <div className="aqi-header">
        <div className="aqi-title-group">
          <div className="metric-head">
            <Wind size={15} className="metric-icon" aria-hidden="true" />
            <span className="metric-label">Air Quality</span>
          </div>
          {primaryScore && category && (
            <div className="aqi-score-row">
              <span className="aqi-score tabular-nums">{Math.round(primaryScore.value)}</span>
              <span className={`aqi-status aqi-tone-${category.tone}`}>{category.label}</span>
              <span className="aqi-scale-note">{primaryScore.scaleLabel}</span>
            </div>
          )}
        </div>
        {typeof airQuality.usAqi === 'number' && typeof airQuality.europeanAqi === 'number' && (
          <span className="aqi-secondary-index tabular-nums">
            EU AQI {Math.round(airQuality.europeanAqi)}
          </span>
        )}
      </div>

      {primaryScore && category && (
        <>
          <div className="aqi-spectrum-track" aria-hidden="true">
            <span className="aqi-spectrum-marker" style={{ left: `${markerPct}%` }} />
          </div>
          <p className="aqi-advice">{category.advice}</p>
        </>
      )}

      {pollutants.length > 0 && (
        <div className="pollutant-grid" role="list" aria-label="Pollutant breakdown">
          {pollutants.map((p) => (
            <div key={p.symbol} className="pollutant-cell" role="listitem">
              <span className="pollutant-symbol">{p.symbol}</span>
              <span className="pollutant-value tabular-nums">
                {p.value.toFixed(p.digits)}
                <span className="pollutant-unit"> {p.unit}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
