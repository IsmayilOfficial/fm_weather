import { CloudOff, LocateFixed, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  onUseGps: () => void;
}

export function ErrorState({ message, onRetry, onUseGps }: ErrorStateProps) {
  return (
    <div className="glass-card error-card" role="alert">
      <div className="error-icon-wrap">
        <CloudOff size={28} aria-hidden="true" />
      </div>
      <h2 className="error-title">Weather data unavailable</h2>
      <p className="error-message">{message}</p>
      <div className="error-actions">
        <button type="button" className="primary-btn" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Try again</span>
        </button>
        <button type="button" className="secondary-btn" onClick={onUseGps}>
          <LocateFixed size={15} aria-hidden="true" />
          <span>Use GPS location</span>
        </button>
      </div>
    </div>
  );
}
