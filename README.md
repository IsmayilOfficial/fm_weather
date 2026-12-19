# Aurora Weather

A modern, responsive weather dashboard built with **React 18**, **TypeScript**, and **Vite**, delivering live atmospheric conditions, interactive 24-hour temperature trends, 7-day outlooks, solar path tracking, and dual dark/light themes.

<p align="left">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white" alt="Leaflet" />
</p>

---

## Languages & Technologies

<p align="left">
  <a href="https://www.typescriptlang.org/" target="_blank" rel="noreferrer">
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg" alt="TypeScript" width="40" height="40" />
  </a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/HTML" target="_blank" rel="noreferrer">
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" alt="HTML5" width="40" height="40" />
  </a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/CSS" target="_blank" rel="noreferrer">
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg" alt="CSS3" width="40" height="40" />
  </a>
  <a href="https://react.dev/" target="_blank" rel="noreferrer">
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg" alt="React" width="40" height="40" />
  </a>
  <a href="https://vite.dev/" target="_blank" rel="noreferrer">
    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg" alt="Vite" width="40" height="40" />
  </a>
</p>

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
