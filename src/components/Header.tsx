import { LocateFixed, Radar, RefreshCw } from 'lucide-react';
import {
  FavoriteCity,
  GeocodingResult,
  LocationInfo,
  TemperatureUnit,
  ThemeMode,
} from '../types/weather';
import { FavoritesMenu } from './FavoritesMenu';
import { LocationSearch } from './LocationSearch';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  currentLocation?: LocationInfo;
  favorites: FavoriteCity[];
  isCurrentSaved: boolean;
  onToggleFavorite: (location: LocationInfo) => void;
  onRemoveFavorite: (id: string) => void;
  unit: TemperatureUnit;
  onUnitChange: (unit: TemperatureUnit) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUseGps: () => void;
  onRefresh: () => void;
  onOpenRadar: () => void;
  onSelectCity: (city: GeocodingResult) => void;
  isLocating: boolean;
  isRefreshing: boolean;
  hasWeather: boolean;
}

export function Header({
  currentLocation,
  favorites,
  isCurrentSaved,
  onToggleFavorite,
  onRemoveFavorite,
  unit,
  onUnitChange,
  theme,
  onToggleTheme,
  onUseGps,
  onRefresh,
  onOpenRadar,
  onSelectCity,
  isLocating,
  isRefreshing,
  hasWeather,
}: HeaderProps) {
  return (
    <header className="aurora-header">
      <div className="aurora-header-inner">
        <div className="brand-lockup">
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            className="brand-mark"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="auroraBrandGrad" x1="2" y1="4" x2="30" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="55%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#2DD4BF" />
              </linearGradient>
            </defs>
            <path
              d="M5 21C7.5 13 13 9 16.5 9C20 9 24.5 13.5 27 21"
              stroke="url(#auroraBrandGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M9.5 23.5C11.5 18 14 15.5 16.5 15.5C19 15.5 21.5 18 23.5 23.5"
              stroke="url(#auroraBrandGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
            <circle cx="16.5" cy="7" r="2" fill="#38BDF8" />
          </svg>
          <span className="brand-wordmark">Aurora Weather</span>
        </div>

        <div className="header-search-slot">
          <LocationSearch onSelectCity={onSelectCity} currentLocationName={currentLocation?.name} />
        </div>

        <div className="header-actions">
          <FavoritesMenu
            favorites={favorites}
            currentLocation={currentLocation}
            isCurrentSaved={isCurrentSaved}
            unit={unit}
            onSelectCity={onSelectCity}
            onToggleCurrent={onToggleFavorite}
            onRemoveFavorite={onRemoveFavorite}
          />

          <button
            type="button"
            className="action-button"
            onClick={onOpenRadar}
            disabled={!hasWeather}
            aria-label="Open interactive weather radar map"
            title="Open weather radar map"
          >
            <Radar size={16} aria-hidden="true" />
            <span className="action-label">Radar</span>
          </button>

          <button
            type="button"
            className="action-button"
            onClick={onUseGps}
            disabled={isLocating}
            aria-label="Use current GPS location"
            title="Use current GPS location"
          >
            <LocateFixed size={16} className={isLocating ? 'spin-anim' : ''} aria-hidden="true" />
            <span className="action-label">GPS</span>
          </button>

          <div className="unit-switch" role="group" aria-label="Temperature unit">
            <button
              type="button"
              className={`unit-btn ${unit === 'C' ? 'is-active' : ''}`}
              onClick={() => onUnitChange('C')}
              aria-pressed={unit === 'C'}
            >
              °C
            </button>
            <button
              type="button"
              className={`unit-btn ${unit === 'F' ? 'is-active' : ''}`}
              onClick={() => onUnitChange('F')}
              aria-pressed={unit === 'F'}
            >
              °F
            </button>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh weather data"
            title="Refresh weather data"
          >
            <RefreshCw size={17} className={isRefreshing ? 'spin-anim' : ''} aria-hidden="true" />
          </button>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
