import { AlertTriangle, ChevronDown, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WeatherAlert } from '../types/weather';
import { formatTimeFromIso } from '../utils/temperature';

interface WeatherAlertBannerProps {
  alerts?: WeatherAlert[];
  locationKey: string;
}

const AUTO_DISMISS_MS = 12000;

export function WeatherAlertBanner({ alerts, locationKey }: WeatherAlertBannerProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Reset dismissals when user switches locations
  useEffect(() => {
    setDismissedIds([]);
    setExpanded(false);
  }, [locationKey]);

  const activeAlerts = (alerts ?? []).filter((a) => !dismissedIds.includes(a.id));
  const currentAlert = activeAlerts[0];

  // Auto-dismiss subtle alert after 12 seconds unless paused or expanded
  useEffect(() => {
    if (!currentAlert || isPaused || expanded) return;
    const timer = window.setTimeout(() => {
      setDismissedIds((prev) => (prev.includes(currentAlert.id) ? prev : [...prev, currentAlert.id]));
    }, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [currentAlert, isPaused, expanded]);

  if (!currentAlert) return null;

  const isWarning = currentAlert.severity === 'warning';
  const Icon = isWarning ? AlertTriangle : Info;

  return (
    <div
      key={`${locationKey}-${currentAlert.id}`}
      className={`alert-toast alert-${currentAlert.severity}`}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="alert-toast-main">
        <div className="alert-toast-content">
          <Icon size={16} className="alert-toast-icon" aria-hidden="true" />
          <div className="alert-toast-text">
            <span className="alert-toast-title">{currentAlert.event}</span>
            <span aria-hidden="true" className="alert-toast-sep">·</span>
            <span className="alert-toast-source">{currentAlert.source}</span>
            {currentAlert.endsAt && (
              <>
                <span aria-hidden="true" className="alert-toast-sep">·</span>
                <span className="alert-toast-source tabular-nums">
                  Until {formatTimeFromIso(currentAlert.endsAt)}
                </span>
              </>
            )}
            {activeAlerts.length > 1 && (
              <>
                <span aria-hidden="true" className="alert-toast-sep">·</span>
                <span className="alert-toast-source tabular-nums">
                  +{activeAlerts.length - 1} more
                </span>
              </>
            )}
          </div>
        </div>

        <div className="alert-toast-actions">
          {currentAlert.description && (
            <button
              type="button"
              className="alert-toast-btn"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label={expanded ? 'Hide alert details' : 'Show alert details'}
            >
              <ChevronDown
                size={15}
                className={expanded ? 'alert-chevron-rotated' : ''}
                aria-hidden="true"
              />
            </button>
          )}
          <button
            type="button"
            className="alert-toast-btn"
            onClick={() => {
              setExpanded(false);
              setDismissedIds((prev) => [...prev, currentAlert.id]);
            }}
            aria-label="Dismiss weather alert"
            title="Dismiss"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {expanded && currentAlert.description && (
        <p className="alert-toast-desc">{currentAlert.description}</p>
      )}

      {!expanded && (
        <div className="alert-progress-track" aria-hidden="true">
          <div
            className={`alert-progress-bar ${isPaused ? 'is-paused' : ''}`}
            style={{ animationDuration: `${AUTO_DISMISS_MS}ms` }}
          />
        </div>
      )}
    </div>
  );
}
