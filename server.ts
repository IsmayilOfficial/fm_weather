import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

async function startServer() {
  const app = express();
  app.use(express.json());

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  app.post('/api/ai/weather-summary', async (req, res) => {
    const { location, current, today, airQuality } = req.body;

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY not configured');
      }

      const prompt = `You are a professional meteorologist and wellness advisor for Aurora Weather.
Analyze the following live weather data for ${location?.name || 'Current Location'}, ${location?.country || ''}:
- Temperature: ${current?.tempC}°C (Feels like ${current?.feelsLikeC}°C)
- Condition: ${current?.condition?.label}
- Humidity: ${current?.humidity}% | Pressure: ${current?.pressureHpa} hPa | Wind: ${current?.windSpeedMs} m/s
- UV Index: ${current?.uvIndex} | AQI: ${airQuality?.usAqi ?? 'N/A'}
- Today's High: ${today?.highC}°C, Low: ${today?.lowC}°C

Provide:
1. A concise, poetic yet precise daily weather summary (2-3 sentences).
2. Practical clothing and outdoor activity recommendations.
3. A wellness tip based on UV, AQI, and humidity.
Return clear JSON with keys: "summary" (string), "activities" (array of strings), "wellness" (string).`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: 'You are Aurora AI, a sophisticated meteorological assistant. Return strictly valid JSON with keys summary, activities, wellness.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              activities: { type: 'array', items: { type: 'string' } },
              wellness: { type: 'string' },
            },
            required: ['summary', 'activities', 'wellness'],
          },
        },
        store: false,
      });

      const text = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err: any) {
      // Graceful local fallback when AI key is missing or encounters permissions/scope limits
      const temp = current?.tempC ?? 20;
      const label = current?.condition?.label ?? 'Clear';
      const wind = current?.windSpeedMs ?? 3;
      const uv = current?.uvIndex ?? 3;
      const aqi = airQuality?.usAqi ?? 40;

      let summary = `Current atmospheric conditions in ${location?.name || 'the area'} feature ${label.toLowerCase()} with a temperature of ${Math.round(temp)}°C. Barometric pressure is stable and winds are gentle at approximately ${Math.round(wind * 3.6)} km/h.`;
      let activities = ['Outdoor walk', 'Jogging', 'Cycling', 'Photography'];
      let wellness = 'Conditions are comfortable for outdoor activities.';

      if (temp > 28) {
        summary = `Warm and sunny conditions prevail across ${location?.name || 'the area'} with temperatures reaching ${Math.round(temp)}°C. Stay hydrated and seek shade during peak sunlight hours.`;
        activities = ['Early morning walk', 'Swimming', 'Indoor relaxation'];
        wellness = 'High temperatures expected. Drink plenty of water and wear sunscreen.';
      } else if (temp < 5) {
        summary = `Chilly meteorological conditions in ${location?.name || 'the area'} with temperatures around ${Math.round(temp)}°C. Bundle up warmly before heading outside.`;
        activities = ['Hot coffee at a cozy café', 'Brisk winter walk', 'Indoor reading'];
        wellness = 'Cold temperatures require layered clothing and thermal protection.';
      }

      if (uv >= 6) {
        wellness += ` UV index is high (${uv.toFixed(1)}), apply SPF 30+ sunscreen.`;
      }
      if (aqi >= 100) {
        wellness += ` Air quality index is elevated (${Math.round(aqi)}), sensitive groups should limit strenuous outdoor exertion.`;
      }

      res.json({ summary, activities, wellness });
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
