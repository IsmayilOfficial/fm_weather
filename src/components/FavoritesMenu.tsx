import { Bookmark, Check, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isSameCoords } from '../hooks/useFavorites';
import { fetchFavoriteSnapshots } from '../services/weatherApi';
import {
  FavoriteCity,
  FavoriteWeatherSnapshot,
  GeocodingResult,
  LocationInfo,
  TemperatureUnit,
} from '../types/weather';
import { formatTemp } from '../utils/temperature';
import { WeatherIcon } from './WeatherIcon';

interface FavoritesMenuProps {
  favorites: FavoriteCity[];
  currentLocation?: LocationInfo;
  isCurrentSaved: boolean;
  unit: TemperatureUnit;
  onSelectCity: (city: GeocodingResult) => void;
  onToggleCurrent: (location: LocationInfo) => void;
  onRemoveFavorite: (id: string) => void;
}

export function FavoritesMenu({
  favorites,
  currentLocation,
  isCurrentSaved,
  unit,
  onSelectCity,
  onToggleCurrent,
  onRemoveFavorite,
}: FavoritesMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<Record<string, FavoriteWeatherSnapshot>>({});
  const [isLoadingSnapshots, setIsLoadingSnapshots] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || favorites.length === 0) return;

    const controller = new AbortController();
    setIsLoadingSnapshots(true);

    fetchFavoriteSnapshots(favorites, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setSnapshots((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {
        // Keep previously loaded snapshots or render names without temp
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingSnapshots(false);
        }
      });

    return () => controller.abort();
  }, [isOpen, favorites]);

  function handleSelectFavorite(fav: FavoriteCity) {
    onSelectCity({
      id: fav.id,
      name: fav.name,
      region: fav.region,
      country: fav.country,
      latitude: fav.latitude,
      longitude: fav.longitude,
      timezone: fav.timezone,
    });
    setIsOpen(false);
  }

  return (
    <div className="favorites-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`action-button favorites-trigger ${isOpen ? 'is-open' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Saved cities (${favorites.length})`}
        title="Saved favorite cities"
      >
        <Bookmark
          size={16}
          className={isCurrentSaved ? 'bookmark-filled' : ''}
          fill={isCurrentSaved ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
        <span className="action-label">Saved</span>
        {favorites.length > 0 && (
          <span className="favorites-count tabular-nums">{favorites.length}</span>
        )}
      </button>

      {isOpen && (
        <div className="favorites-dropdown" role="menu" aria-label="Favorite cities">
          <div className="favorites-header">
            <span className="favorites-title">Favorite Cities</span>
            {currentLocation && (
              <button
                type="button"
                className={`favorites-current-btn ${isCurrentSaved ? 'is-saved' : ''}`}
                onClick={() => onToggleCurrent(currentLocation)}
              >
                {isCurrentSaved ? (
                  <>
                    <Check size={13} aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Plus size={13} aria-hidden="true" />
                    <span>Save {currentLocation.name}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {favorites.length === 0 ? (
            <div className="favorites-empty">
              <p className="favorites-empty-title">No favorite cities yet</p>
              <p className="favorites-empty-desc">
                Save your current city or search locations to switch forecasts in one click.
              </p>
              {currentLocation && (
                <button
                  type="button"
                  className="favorites-empty-cta"
                  onClick={() => onToggleCurrent(currentLocation)}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Add {currentLocation.name}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="favorites-list">
              {favorites.map((fav) => {
                const isActive = currentLocation ? isSameCoords(fav, currentLocation) : false;
                const snap = snapshots[fav.id];
                const subtitle = [fav.region, fav.country].filter(Boolean).join(', ');

                return (
                  <div
                    key={fav.id}
                    className={`favorite-row ${isActive ? 'is-active' : ''}`}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="favorite-select-btn"
                      onClick={() => handleSelectFavorite(fav)}
                    >
                      <div className="favorite-city-meta">
                        <div className="favorite-name-line">
                          <span className="favorite-city-name">{fav.name}</span>
                          {isActive && (
                            <span className="favorite-active-mark" aria-label="Currently selected">
                              Active
                            </span>
                          )}
                        </div>
                        {subtitle && <span className="favorite-city-sub">{subtitle}</span>}
                      </div>

                      <div className="favorite-weather-meta">
                        {snap ? (
                          <>
                            <WeatherIcon condition={snap.condition} size={18} />
                            <span className="favorite-temp tabular-nums">
                              {formatTemp(snap.tempC, unit)}
                            </span>
                          </>
                        ) : isLoadingSnapshots ? (
                          <span className="favorite-temp-loading" aria-hidden="true" />
                        ) : null}
                      </div>
                    </button>

                    <button
                      type="button"
                      className="favorite-remove-btn"
                      onClick={() => onRemoveFavorite(fav.id)}
                      aria-label={`Remove ${fav.name} from favorites`}
                      title={`Remove ${fav.name}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
