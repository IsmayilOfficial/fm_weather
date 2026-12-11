import { ArrowDown, ArrowUp } from 'lucide-react';

export type temperature = {
  high: number;
  low: number;
};

export default function WeatherDetails({ temp }: { temp: temperature }) {
  return (
    <div className="weather-details-row">
      <span className="detail-temp">{temp.low}</span>
      <ArrowDown size={30} color="blue" aria-label="Low temperature" />
      <span className="detail-temp-high">{temp.high}</span>
      <ArrowUp size={30} color="red" aria-label="High temperature" />
    </div>
  );
}
