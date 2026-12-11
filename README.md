# Aurora Weather

A modern, responsive weather dashboard built with **React 18**, **TypeScript**, and **Vite**, delivering live atmospheric conditions, interactive 24-hour temperature trends, 7-day outlooks, solar path tracking, and dual dark/light themes.

---

## Screenshots

### Dark Mode (Desktop)
![Aurora Weather Dark Mode Desktop](src/assets/images/aurora_dark_desktop_clean_1797017426686.jpg)

### Light Mode (Desktop)
![Aurora Weather Light Mode Desktop](src/assets/images/aurora_light_desktop_1797017414950.jpg)

### Mobile Responsive View
<img src="src/assets/images/aurora_mobile_view_1797017414735.jpg" alt="Aurora Weather Mobile View" width="360" />

---

## Features

- **Weather-Adaptive Hero**: Atmospheric gradients and bespoke animated SVG weather illustrations that respond to live sky conditions and day/night cycles.
- **Dual Theme System**: Intentionally crafted **Dark Mode** (midnight navy & translucent glass) and **Light Mode** (warm off-white & sky-blue accents) with `localStorage` persistence.
- **24-Hour Forecast & Trend Curve**: Interactive SVG temperature curve paired with a horizontally scrollable hourly forecast strip highlighting the current local hour.
- **7-Day Outlook**: Daily high/low temperatures with normalized thermal range bars and expandable wind, UV, and precipitation details.
- **Atmospheric Metrics**: Real-data cards for Feels Like, Humidity, Wind Speed & Compass Direction, UV Index, Barometric Pressure, and Visibility (rendered only when live data is available).
- **Solar Path Tracker**: Live semicircle horizon arc calculating current sun position, sunrise/sunset times, and remaining daylight.
- **Location Search & GPS**: Debounced city autocomplete with recent searches, browser geolocation with graceful fallback, and `°C` / `°F` unit switching.

---

## Data Sources

- **OpenWeather API** *(optional)*: Used automatically when `VITE_OPENWEATHER_API_KEY` is configured.
- **Open-Meteo API**: Built-in zero-key fallback providing live current conditions, 24-hour forecasts, 7-day daily data, UV index, visibility, and geocoding.

---

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**
   Copy `.env.example` to `.env` and add an OpenWeather key if desired:
   ```env
   VITE_OPENWEATHER_API_KEY=your_api_key_here
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Type-check and build for production**
   ```bash
   npm run lint
   npm run build
   ```
