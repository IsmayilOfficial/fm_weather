import { Clock, MapPin, Search, X } from 'lucide-react';
import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { searchLocations } from '../services/geocoding';
import { GeocodingResult } from '../types/weather';

const RECENT_KEY = 'aurora_weather_recent_locations';

interface LocationSearchProps {
  onSelectCity: (city: GeocodingResult) => void;
  currentLocationName?: string;
}

function loadRecent(): GeocodingResult[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(city: GeocodingResult) {
  try {
    const existing = loadRecent().filter(
      (c) => Math.abs(c.latitude - city.latitude) > 0.02 || Math.abs(c.longitude - city.longitude) > 0.02
    );
    const updated = [city, ...existing].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function LocationSearch({ onSelectCity, currentLocationName }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [recentCities, setRecentCities] = useState<GeocodingResult[]>(loadRecent);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setHighlightedIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const items = await searchLocations(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setResults(items);
          setHighlightedIndex(items.length > 0 ? 0 : -1);
          setIsOpen(true);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Unable to search cities right now.');
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const showRecent = query.trim().length < 2 && recentCities.length > 0;
  const displayedItems = showRecent ? recentCities : results;

  function handleSelect(city: GeocodingResult) {
    saveRecent(city);
    setRecentCities(loadRecent());
    setQuery('');
    setResults([]);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onSelectCity(city);
    inputRef.current?.blur();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (displayedItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % displayedItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? displayedItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleSelect(displayedItems[highlightedIndex]);
    }
  }

  return (
    <div className="search-wrapper" ref={containerRef}>
      <div className="search-input-shell">
        <Search size={16} className="search-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className="search-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={currentLocationName ? `Search city (now: ${currentLocationName})` : 'Search city or region...'}
          aria-label="Search city or location"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          role="combobox"
        />
        {query.length > 0 && (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && (query.trim().length >= 2 || showRecent) && (
        <div className="search-dropdown" role="listbox">
          {showRecent && (
            <div className="search-dropdown-heading">Recent locations</div>
          )}

          {isSearching && (
            <div className="search-status">Searching locations...</div>
          )}

          {!isSearching && searchError && (
            <div className="search-status">{searchError}</div>
          )}

          {!isSearching && !searchError && query.trim().length >= 2 && results.length === 0 && (
            <div className="search-status">No matching cities found for “{query.trim()}”.</div>
          )}

          {!isSearching &&
            displayedItems.map((item, idx) => {
              const subtitle = [item.region, item.country].filter(Boolean).join(', ');
              const isActive = idx === highlightedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className={`search-option ${isActive ? 'is-highlighted' : ''}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                >
                  <span className="search-option-icon">
                    {showRecent ? <Clock size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
                  </span>
                  <span className="search-option-text">
                    <span className="search-option-name">{item.name}</span>
                    {subtitle && <span className="search-option-sub">{subtitle}</span>}
                  </span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
