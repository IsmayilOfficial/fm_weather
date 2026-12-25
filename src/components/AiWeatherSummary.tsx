import React, { useEffect, useState } from 'react';
import { Sparkles, Compass, HeartPulse, RefreshCw } from 'lucide-react';
import { WeatherBundle } from '../types/weather';

interface AiWeatherSummaryProps {
  weather: WeatherBundle | null;
}

interface AiResponse {
  summary: string;
  activities: string[];
  wellness: string;
}

export function AiWeatherSummary({ weather }: AiWeatherSummaryProps) {
  const [data, setData] = useState<AiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = async () => {
    if (!weather) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/weather-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: weather.location,
          current: weather.current,
          today: weather.today,
          airQuality: weather.airQuality,
        }),
      });
      if (!res.ok) throw new Error('Failed to generate AI summary');
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError('Unable to fetch AI insights at this moment.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (weather) {
      fetchSummary();
    }
  }, [weather?.location.latitude, weather?.location.longitude]);

  if (!weather) return null;

  return (
    <section className="glass-card section-card ai-summary-card" aria-label="Aurora AI Weather Insights">
      <div className="section-header">
        <div className="ai-title-wrap">
          <Sparkles className="ai-badge-icon" size={18} aria-hidden="true" />
          <h2 className="section-title">Aurora AI Intelligence</h2>
        </div>
        <button
          type="button"
          className="ai-refresh-btn"
          onClick={fetchSummary}
          disabled={isLoading}
          aria-label="Regenerate AI Weather Insights"
        >
          <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} aria-hidden="true" />
          <span>{isLoading ? 'Analyzing...' : 'Refresh'}</span>
        </button>
      </div>

      {isLoading && !data && (
        <div className="ai-loading-state">
          <div className="ai-pulse-dot" />
          <p>Aurora AI is analyzing atmospheric metrics and satellite readings...</p>
        </div>
      )}

      {error && !data && (
        <p className="empty-copy">{error}</p>
      )}

      {data && (
        <div className="ai-content-grid">
          <div className="ai-summary-text-block">
            <p className="ai-main-summary">{data.summary}</p>
          </div>

          <div className="ai-insights-split">
            <div className="ai-insight-box">
              <div className="ai-insight-header">
                <Compass size={15} className="text-accent" aria-hidden="true" />
                <h3>Recommended Activities</h3>
              </div>
              <ul className="ai-chip-list">
                {data.activities.map((act, idx) => (
                  <li key={idx} className="ai-chip">
                    {act}
                  </li>
                ))}
              </ul>
            </div>

            <div className="ai-insight-box">
              <div className="ai-insight-header">
                <HeartPulse size={15} className="text-accent" aria-hidden="true" />
                <h3>Health & Wellness Advisory</h3>
              </div>
              <p className="ai-wellness-copy">{data.wellness}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
