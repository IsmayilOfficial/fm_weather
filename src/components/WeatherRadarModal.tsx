import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CloudRain,
  Crosshair,
  Minus,
  Pause,
  Play,
  Plus,
  Wind,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isSameCoords } from '../hooks/useFavorites';
import {
  fetchRainViewerFrames,
  fetchWindGrid,
  RadarFrame,
  WindGridPoint,
} from '../services/radarApi';
import { fetchFavoriteSnapshots } from '../services/weatherApi';
import {
  FavoriteCity,
  FavoriteWeatherSnapshot,
  GeocodingResult,
  LocationInfo,
  TemperatureUnit,
  ThemeMode,
} from '../types/weather';
import { formatTemp, formatWindSpeed, getCompassDirection } from '../utils/temperature';

interface WeatherRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: LocationInfo;
  currentTempC: number;
  favorites: FavoriteCity[];
  onSelectCity: (city: GeocodingResult) => void;
  theme: ThemeMode;
  unit: TemperatureUnit;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getWindColor(speedMs: number): string {
  const kmh = speedMs * 3.6;
  if (kmh < 15) return '#38BDF8';
  if (kmh < 35) return '#2DD4BF';
  if (kmh < 55) return '#FBBF24';
  return '#FB7185';
}

function formatFrameTime(unixSec: number, utcOffsetSeconds: number): string {
  const shifted = new Date((unixSec + utcOffsetSeconds) * 1000);
  return shifted.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

export function WeatherRadarModal({
  isOpen,
  onClose,
  location,
  currentTempC,
  favorites,
  onSelectCity,
  theme,
  unit,
}: WeatherRadarModalProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const owmWindLayerRef = useRef<L.TileLayer | null>(null);
  const windVectorLayerRef = useRef<L.LayerGroup | null>(null);
  const favoritePinsLayerRef = useRef<L.LayerGroup | null>(null);
  const cityMarkerRef = useRef<L.Marker | null>(null);

  const [showPrecipitation, setShowPrecipitation] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [radarHost, setRadarHost] = useState('https://tilecache.rainviewer.com');
  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [radarError, setRadarError] = useState<string | null>(null);
  const [isLoadingRadar, setIsLoadingRadar] = useState(false);
  const [windPoints, setWindPoints] = useState<WindGridPoint[]>([]);
  const [isLoadingWind, setIsLoadingWind] = useState(false);
  const [favoriteSnapshots, setFavoriteSnapshots] = useState<Record<string, FavoriteWeatherSnapshot>>({});

  // Close on Escape and lock background scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Fetch RainViewer live radar timeline when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    setIsLoadingRadar(true);
    setRadarError(null);

    fetchRainViewerFrames(controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        setRadarHost(payload.host);
        setFrames(payload.frames);
        const lastPastIdx = payload.frames.reduce(
          (acc, f, idx) => (f.kind === 'past' ? idx : acc),
          0
        );
        setFrameIndex(lastPastIdx);
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          setRadarError('Live precipitation radar frames are temporarily unavailable.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingRadar(false);
        }
      });

    return () => controller.abort();
  }, [isOpen]);

  // Fetch live temperature snapshots for saved favorite city pins
  useEffect(() => {
    if (!isOpen || favorites.length === 0) return;
    const controller = new AbortController();

    fetchFavoriteSnapshots(favorites, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setFavoriteSnapshots((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {
        // Favorite pins still render without temp if snapshot fetch fails
      });

    return () => controller.abort();
  }, [isOpen, favorites]);

  // Play / Pause radar animation loop
  useEffect(() => {
    if (!isOpen || !isPlaying || !showPrecipitation || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 850);
    return () => window.clearInterval(timer);
  }, [isOpen, isPlaying, showPrecipitation, frames.length]);

  const loadWindForCurrentBounds = useCallback(
    (map: L.Map, signal?: AbortSignal) => {
      const b = map.getBounds();
      setIsLoadingWind(true);
      fetchWindGrid(
        {
          south: b.getSouth(),
          north: b.getNorth(),
          west: b.getWest(),
          east: b.getEast(),
        },
        signal
      )
        .then((pts) => {
          if (!signal?.aborted) {
            setWindPoints(pts);
          }
        })
        .catch(() => {
          // Retain last known wind vectors if request fails or aborts
        })
        .finally(() => {
          if (!signal?.aborted) {
            setIsLoadingWind(false);
          }
        });
    },
    []
  );

  // Initialize Leaflet map instance
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [location.latitude, location.longitude],
      zoom: 6,
      minZoom: 3,
      maxZoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    mapRef.current = map;
    windVectorLayerRef.current = L.layerGroup().addTo(map);
    favoritePinsLayerRef.current = L.layerGroup().addTo(map);

    let moveAbort: AbortController | null = null;
    let moveTimer: number | null = null;

    const triggerWindFetch = () => {
      if (moveTimer) window.clearTimeout(moveTimer);
      moveTimer = window.setTimeout(() => {
        moveAbort?.abort();
        moveAbort = new AbortController();
        loadWindForCurrentBounds(map, moveAbort.signal);
      }, 320);
    };

    map.on('moveend', triggerWindFetch);

    // Initial wind load & invalidateSize after modal transition settles
    const initTimer = window.setTimeout(() => {
      map.invalidateSize();
      moveAbort = new AbortController();
      loadWindForCurrentBounds(map, moveAbort.signal);
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
      if (moveTimer) window.clearTimeout(moveTimer);
      moveAbort?.abort();
      map.off('moveend', triggerWindFetch);
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      radarLayerRef.current = null;
      owmWindLayerRef.current = null;
      windVectorLayerRef.current = null;
      favoritePinsLayerRef.current = null;
      cityMarkerRef.current = null;
    };
  }, [isOpen, location.latitude, location.longitude, loadWindForCurrentBounds]);

  // Sync base map tiles with Dark / Light theme
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }

    const tileUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

    const base = L.tileLayer(tileUrl, {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    });
    base.addTo(map);
    base.bringToBack();
    baseLayerRef.current = base;
  }, [isOpen, theme]);

  // Sync active city marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (cityMarkerRef.current) {
      map.removeLayer(cityMarkerRef.current);
    }

    const cityIcon = L.divIcon({
      className: 'radar-city-marker',
      html: `<div class="radar-city-pin"><span class="radar-city-pulse"></span><span class="radar-city-core"></span></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const marker = L.marker([location.latitude, location.longitude], { icon: cityIcon, zIndexOffset: 200 })
      .bindTooltip(`${escapeHtml(location.name)} · ${formatTemp(currentTempC, unit)}`, {
        direction: 'top',
        offset: [0, -10],
        className: 'radar-tooltip',
      })
      .addTo(map);

    cityMarkerRef.current = marker;
  }, [isOpen, location.latitude, location.longitude, location.name, currentTempC, unit]);

  // Sync saved favorite city pins on map
  useEffect(() => {
    const map = mapRef.current;
    const pinGroup = favoritePinsLayerRef.current;
    if (!map || !pinGroup) return;

    pinGroup.clearLayers();

    favorites.forEach((fav) => {
      if (isSameCoords(fav, location)) return;
      const snap = favoriteSnapshots[fav.id];
      const tempLabel = snap ? formatTemp(snap.tempC, unit) : '';
      const safeName = escapeHtml(fav.name);

      const icon = L.divIcon({
        className: 'radar-fav-marker',
        html: `
          <div class="radar-fav-pin" title="${safeName}">
            <span class="radar-fav-dot"></span>
            <span class="radar-fav-label">${safeName}${tempLabel ? ` <strong>${tempLabel}</strong>` : ''}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const tooltipText = snap
        ? `${safeName} · ${formatTemp(snap.tempC, unit)} · ${escapeHtml(snap.condition.label)} (Click to switch)`
        : `${safeName} · Saved city (Click to switch)`;

      L.marker([fav.latitude, fav.longitude], { icon, zIndexOffset: 100 })
        .bindTooltip(tooltipText, {
          direction: 'top',
          offset: [0, -14],
          className: 'radar-tooltip',
        })
        .on('click', () => {
          onSelectCity({
            id: fav.id,
            name: fav.name,
            region: fav.region,
            country: fav.country,
            latitude: fav.latitude,
            longitude: fav.longitude,
            timezone: fav.timezone,
          });
        })
        .addTo(pinGroup);
    });
  }, [isOpen, favorites, favoriteSnapshots, location, unit, onSelectCity]);

  // Sync RainViewer / OpenWeather precipitation tile overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (!showPrecipitation) return;

    const currentFrame = frames[frameIndex];
    const owmKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

    if (currentFrame) {
      const layer = L.tileLayer(
        `${radarHost}${currentFrame.path}/256/{z}/{x}/{y}/6/1_1.png`,
        {
          opacity: 0.72,
          maxNativeZoom: 12,
          maxZoom: 18,
          zIndex: 20,
          attribution: 'Radar: RainViewer',
        }
      );
      layer.addTo(map);
      radarLayerRef.current = layer;
    } else if (owmKey && owmKey.trim().length > 0) {
      const layer = L.tileLayer(
        `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${encodeURIComponent(owmKey.trim())}`,
        {
          opacity: 0.72,
          maxZoom: 18,
          zIndex: 20,
          attribution: 'Radar: OpenWeather',
        }
      );
      layer.addTo(map);
      radarLayerRef.current = layer;
    }
  }, [isOpen, showPrecipitation, radarHost, frames, frameIndex]);

  // Sync Wind vector markers & optional OpenWeather wind tile layer
  useEffect(() => {
    const map = mapRef.current;
    const vectorGroup = windVectorLayerRef.current;
    if (!map || !vectorGroup) return;

    vectorGroup.clearLayers();
    if (owmWindLayerRef.current) {
      map.removeLayer(owmWindLayerRef.current);
      owmWindLayerRef.current = null;
    }

    if (!showWind) return;

    const owmKey = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;
    if (owmKey && owmKey.trim().length > 0) {
      const owmWind = L.tileLayer(
        `https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${encodeURIComponent(owmKey.trim())}`,
        {
          opacity: 0.45,
          maxZoom: 18,
          zIndex: 15,
        }
      );
      owmWind.addTo(map);
      owmWindLayerRef.current = owmWind;
    }

    windPoints.forEach((pt) => {
      const flowDeg = (pt.windDirectionDeg + 180) % 360;
      const color = getWindColor(pt.windSpeedMs);
      const speedFormatted = formatWindSpeed(pt.windSpeedMs, unit);
      const dir = getCompassDirection(pt.windDirectionDeg);

      const icon = L.divIcon({
        className: 'radar-wind-marker',
        html: `
          <div class="wind-vector-badge" style="--wind-color:${color}">
            <svg width="24" height="24" viewBox="0 0 24 24" style="transform:rotate(${flowDeg}deg)">
              <path d="M12 3L16.5 14L12 11.4L7.5 14L12 3Z" fill="${color}" />
              <line x1="12" y1="11" x2="12" y2="20" stroke="${color}" stroke-width="2" stroke-linecap="round" />
            </svg>
            <span class="wind-vector-speed">${speedFormatted.value}</span>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      L.marker([pt.latitude, pt.longitude], { icon })
        .bindTooltip(
          `Wind ${speedFormatted.value} ${speedFormatted.unitLabel} · From ${dir.cardinal} (${Math.round(pt.windDirectionDeg)}°)`,
          {
            direction: 'top',
            offset: [0, -12],
            className: 'radar-tooltip',
          }
        )
        .addTo(vectorGroup);
    });
  }, [isOpen, showWind, windPoints, unit]);

  if (!isOpen) return null;

  const activeFrame = frames[frameIndex];
  const lastPastIdx = frames.reduce((acc, f, idx) => (f.kind === 'past' ? idx : acc), -1);
  const frameTag = !activeFrame
    ? ''
    : frameIndex === lastPastIdx
      ? 'Live'
      : activeFrame.kind === 'nowcast'
        ? 'Forecast'
        : 'Past';

  function handleRecenter() {
    mapRef.current?.flyTo([location.latitude, location.longitude], 6, { duration: 0.6 });
  }

  return (
    <div
      className="radar-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="radar-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Interactive weather radar for ${location.name}`}
      >
        <div className="radar-modal-header">
          <div className="radar-title-group">
            <h2 className="radar-title">Atmospheric Radar</h2>
            <span className="radar-subtitle">
              {location.name}
              {location.country ? `, ${location.country}` : ''}
            </span>
          </div>

          <div className="radar-layer-toggles">
            <button
              type="button"
              className={`radar-toggle-btn ${showPrecipitation ? 'is-active' : ''}`}
              onClick={() => setShowPrecipitation((v) => !v)}
              aria-pressed={showPrecipitation}
            >
              <CloudRain size={15} aria-hidden="true" />
              <span>Precipitation</span>
            </button>

            <button
              type="button"
              className={`radar-toggle-btn ${showWind ? 'is-active' : ''}`}
              onClick={() => setShowWind((v) => !v)}
              aria-pressed={showWind}
            >
              <Wind size={15} aria-hidden="true" />
              <span>Wind</span>
            </button>
          </div>

          <button
            type="button"
            className="radar-close-btn"
            onClick={onClose}
            aria-label="Close radar map"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="radar-map-stage">
          <div ref={mapContainerRef} className="radar-leaflet-canvas" />

          <div className="radar-map-controls">
            <button
              type="button"
              className="radar-ctrl-btn"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="radar-ctrl-btn"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="radar-ctrl-btn"
              onClick={handleRecenter}
              aria-label={`Center map on ${location.name}`}
              title={`Center on ${location.name}`}
            >
              <Crosshair size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="radar-legends">
            {showPrecipitation && (
              <div className="radar-legend-card">
                <span className="legend-label">Rain</span>
                <div className="legend-scale precip-scale" aria-hidden="true" />
                <span className="legend-minmax">Light → Heavy</span>
              </div>
            )}
            {showWind && (
              <div className="radar-legend-card">
                <span className="legend-label">Wind</span>
                <div className="legend-scale wind-scale" aria-hidden="true" />
                <span className="legend-minmax">
                  {isLoadingWind ? 'Updating...' : unit === 'F' ? 'mph' : 'km/h'}
                </span>
              </div>
            )}
            {favorites.some((f) => !isSameCoords(f, location)) && (
              <div className="radar-legend-card">
                <span className="legend-fav-dot" aria-hidden="true" />
                <span className="legend-minmax">Saved cities</span>
              </div>
            )}
          </div>
        </div>

        <div className="radar-modal-footer">
          {showPrecipitation ? (
            frames.length > 0 && activeFrame ? (
              <div className="radar-timeline">
                <button
                  type="button"
                  className="radar-play-btn"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause radar animation' : 'Play radar animation'}
                >
                  {isPlaying ? (
                    <Pause size={15} aria-hidden="true" />
                  ) : (
                    <Play size={15} aria-hidden="true" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={frames.length - 1}
                  value={frameIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setFrameIndex(Number(e.target.value));
                  }}
                  className="radar-scrubber"
                  aria-label="Radar time scrubber"
                />

                <div className="radar-time-readout tabular-nums">
                  <span className={`radar-frame-kind ${frameTag === 'Live' ? 'is-live' : ''}`}>
                    {frameTag}
                  </span>
                  <span>{formatFrameTime(activeFrame.time, location.utcOffsetSeconds)}</span>
                </div>
              </div>
            ) : (
              <span className="radar-footer-status">
                {isLoadingRadar
                  ? 'Loading live precipitation radar timeline...'
                  : radarError ?? 'Precipitation overlay active'}
              </span>
            )
          ) : (
            <span className="radar-footer-status">
              {showWind
                ? 'Showing regional wind speed and flow vectors (pan or zoom to update)'
                : 'Enable Precipitation or Wind layer above to inspect conditions'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
