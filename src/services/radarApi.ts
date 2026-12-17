export interface RadarFrame {
  time: number;
  path: string;
  kind: 'past' | 'nowcast';
}

export interface RainViewerPayload {
  host: string;
  frames: RadarFrame[];
}

export interface WindGridPoint {
  latitude: number;
  longitude: number;
  windSpeedMs: number;
  windDirectionDeg: number;
}

interface RainViewerApiResponse {
  host?: string;
  radar?: {
    past?: Array<{ time: number; path: string }>;
    nowcast?: Array<{ time: number; path: string }>;
  };
}

export async function fetchRainViewerFrames(signal?: AbortSignal): Promise<RainViewerPayload> {
  const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', { signal });
  if (!res.ok) {
    throw new Error('Unable to load live radar frames');
  }

  const data: RainViewerApiResponse = await res.json();
  const host = data.host || 'https://tilecache.rainviewer.com';
  const past: RadarFrame[] = (data.radar?.past ?? []).map((f) => ({
    time: f.time,
    path: f.path,
    kind: 'past',
  }));
  const nowcast: RadarFrame[] = (data.radar?.nowcast ?? []).map((f) => ({
    time: f.time,
    path: f.path,
    kind: 'nowcast',
  }));

  return {
    host,
    frames: [...past, ...nowcast],
  };
}

function clampLat(lat: number): number {
  return Math.max(-82, Math.min(82, lat));
}

function wrapLon(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

export async function fetchWindGrid(
  bounds: { south: number; north: number; west: number; east: number },
  signal?: AbortSignal
): Promise<WindGridPoint[]> {
  const rows = 4;
  const cols = 4;
  const latSpan = Math.max(bounds.north - bounds.south, 0.2);
  const lonSpan = Math.max(bounds.east - bounds.west, 0.2);

  const lats: number[] = [];
  const lons: number[] = [];

  for (let r = 0; r < rows; r++) {
    const latFrac = (r + 0.5) / rows;
    const lat = clampLat(bounds.south + latSpan * latFrac);
    for (let c = 0; c < cols; c++) {
      const lonFrac = (c + 0.5) / cols;
      const lon = wrapLon(bounds.west + lonSpan * lonFrac);
      lats.push(Number(lat.toFixed(3)));
      lons.push(Number(lon.toFixed(3)));
    }
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}` +
    `&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error('Unable to load wind field data');
  }

  const raw = await res.json();
  const list: Array<{
    current?: { wind_speed_10m?: number; wind_direction_10m?: number };
  }> = Array.isArray(raw) ? raw : [raw];

  const points: WindGridPoint[] = [];
  for (let i = 0; i < lats.length; i++) {
    const cur = list[i]?.current;
    if (
      cur &&
      typeof cur.wind_speed_10m === 'number' &&
      typeof cur.wind_direction_10m === 'number'
    ) {
      points.push({
        latitude: lats[i],
        longitude: lons[i],
        windSpeedMs: cur.wind_speed_10m,
        windDirectionDeg: cur.wind_direction_10m,
      });
    }
  }

  return points;
}
