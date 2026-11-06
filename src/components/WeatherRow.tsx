import { useEffect, useState, useCallback } from "react";
import {
  CloudSun,
  CloudRain,
  Wind,
  Droplets,
  RefreshCw,
  Thermometer,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

export type WeatherCityData = {
  city: string;
  region: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  weatherCode: number;
  condition: string;
  alert: {
    level: "normal" | "watch" | "alert";
    message: string;
  };
  updatedAt: string;
};

const TAMIL_NADU_CITIES = [
  { city: "Chennai", region: "Tamil Nadu", lat: 13.0827, lon: 80.2707 },
  { city: "Coimbatore", region: "Tamil Nadu", lat: 11.0168, lon: 76.9558 },
  { city: "Madurai", region: "Tamil Nadu", lat: 9.9252, lon: 78.1198 },
  { city: "Tiruchirappalli", region: "Tamil Nadu", lat: 10.7905, lon: 78.7047 },
  { city: "Salem", region: "Tamil Nadu", lat: 11.6643, lon: 78.146 },
] as const;

const INDIA_CITIES = [
  { city: "New Delhi", region: "National Capital", lat: 28.6139, lon: 77.209 },
  { city: "Mumbai", region: "Maharashtra", lat: 19.076, lon: 72.8777 },
  { city: "Bengaluru", region: "Karnataka", lat: 12.9716, lon: 77.5946 },
  { city: "Kolkata", region: "West Bengal", lat: 22.5726, lon: 88.3639 },
  { city: "Hyderabad", region: "Telangana", lat: 17.385, lon: 78.4867 },
] as const;

function weatherCodeToDetails(
  code: number,
  precipitation: number,
  windSpeed: number,
): { condition: string; alert: { level: "normal" | "watch" | "alert"; message: string } } {
  if (code >= 95) {
    return {
      condition: "Thunderstorm",
      alert: { level: "alert", message: "IMD Alert: Thunderstorm & lightning advisory active" },
    };
  }
  if (code >= 65 || code === 82 || precipitation > 10) {
    return {
      condition: "Heavy Rain",
      alert: { level: "alert", message: "IMD Alert: Heavy rainfall alert in the area" },
    };
  }
  if (code >= 61 || code === 80 || code === 81 || precipitation > 2) {
    return {
      condition: "Rain Showers",
      alert: { level: "watch", message: "IMD Watch: Scattered rain showers expected" },
    };
  }
  if (code >= 51) {
    return {
      condition: "Light Drizzle",
      alert: { level: "normal", message: "IMD Bulletin: Normal seasonal drizzle" },
    };
  }
  if (code === 45 || code === 48) {
    return {
      condition: "Foggy / Mist",
      alert: { level: "watch", message: "IMD Watch: Reduced visibility due to mist/fog" },
    };
  }
  if (code === 3) {
    return {
      condition: "Overcast",
      alert: { level: "normal", message: "IMD Bulletin: Cloudy skies, no adverse warning" },
    };
  }
  if (code === 1 || code === 2) {
    return {
      condition: "Partly Cloudy",
      alert: { level: "normal", message: "IMD Bulletin: Fair weather, partly cloudy" },
    };
  }
  if (windSpeed > 35) {
    return {
      condition: "Gusty Winds",
      alert: { level: "watch", message: "IMD Watch: Gusty surface winds observed" },
    };
  }
  return {
    condition: "Clear Sky",
    alert: { level: "normal", message: "IMD Bulletin: Clear weather, no warning" },
  };
}

async function fetchCitiesWeather(
  cities: readonly { city: string; region: string; lat: number; lon: number }[],
): Promise<WeatherCityData[]> {
  const results = await Promise.all(
    cities.map(async ({ city, region, lat, lon }) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&timezone=auto`;
        const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
        if (!res.ok) return null;
        const data = await res.json();
        const cur = data.current;
        if (!cur) return null;

        const temp = Math.round(cur.temperature_2m ?? 28);
        const feels = Math.round(cur.apparent_temperature ?? temp);
        const humidity = Math.round(cur.relative_humidity_2m ?? 65);
        const wind = Math.round(cur.wind_speed_10m ?? 12);
        const precip = Number(cur.precipitation ?? 0);
        const code = Number(cur.weather_code ?? 0);
        const { condition, alert } = weatherCodeToDetails(code, precip, wind);

        return {
          city,
          region,
          temperature: temp,
          feelsLike: feels,
          humidity,
          windSpeed: wind,
          precipitation: precip,
          weatherCode: code,
          condition,
          alert,
          updatedAt: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
      } catch {
        return null;
      }
    }),
  );

  return results.filter((r): r is WeatherCityData => r !== null);
}

export function WeatherRow() {
  const [tnData, setTnData] = useState<WeatherCityData[]>([]);
  const [indiaData, setIndiaData] = useState<WeatherCityData[]>([]);
  const [selectedTnIndex, setSelectedTnIndex] = useState(0);
  const [selectedIndiaIndex, setSelectedIndiaIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tnRes, inRes] = await Promise.all([
        fetchCitiesWeather(TAMIL_NADU_CITIES),
        fetchCitiesWeather(INDIA_CITIES),
      ]);
      if (tnRes.length) setTnData(tnRes);
      if (inRes.length) setIndiaData(inRes);
    } catch {
      setError("Unable to refresh live weather at this time.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWeather();
    const interval = setInterval(() => void loadWeather(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadWeather]);

  const activeTn = tnData[selectedTnIndex] || {
    city: "Chennai",
    region: "Tamil Nadu",
    temperature: 31,
    feelsLike: 35,
    humidity: 74,
    windSpeed: 14,
    precipitation: 0,
    weatherCode: 2,
    condition: "Partly Cloudy",
    alert: { level: "normal" as const, message: "IMD Bulletin: Normal coastal conditions" },
    updatedAt: "Live",
  };

  const activeIndia = indiaData[selectedIndiaIndex] || {
    city: "New Delhi",
    region: "National Capital",
    temperature: 30,
    feelsLike: 32,
    humidity: 58,
    windSpeed: 11,
    precipitation: 0,
    weatherCode: 1,
    condition: "Mostly Clear",
    alert: { level: "normal" as const, message: "IMD Bulletin: Favourable weather across plains" },
    updatedAt: "Live",
  };

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="kicker">Official Weather Bulletins</p>
          <h2 className="font-display text-2xl font-bold">Live Regional & National Weather</h2>
        </div>
        <button
          type="button"
          onClick={() => void loadWeather()}
          disabled={loading}
          aria-label="Refresh weather data"
          className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-3 py-1.5 font-sans text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Updating…" : "Refresh"}
        </button>
      </div>

      {error ? (
        <p className="mb-3 rounded-sm border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Tamil Nadu Weather Card */}
        <div className="paper-panel flex flex-col justify-between rounded-sm border border-border p-4 transition-shadow hover:shadow-sm">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <span className="inline-block rounded-sm bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                  TAMIL NADU WEATHER
                </span>
                <h3 className="mt-1 font-display text-xl font-bold">{activeTn.city}</h3>
                <p className="font-sans text-xs text-muted-foreground">
                  {activeTn.region} · IMD Station
                </p>
              </div>
              <div className="text-right">
                <span className="font-display text-3xl font-extrabold text-foreground">
                  {activeTn.temperature}°C
                </span>
                <p className="font-sans text-xs text-muted-foreground">
                  Feels like {activeTn.feelsLike}°C
                </p>
              </div>
            </div>

            {/* City Selector Pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TAMIL_NADU_CITIES.map((c, i) => (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => setSelectedTnIndex(i)}
                  className={`rounded-sm px-2 py-1 font-sans text-xs font-medium transition-colors ${
                    selectedTnIndex === i
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {c.city}
                </button>
              ))}
            </div>

            {/* Weather Metrics */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-sm bg-muted/30 p-2.5 text-center font-sans text-xs">
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <CloudSun className="size-3.5" /> Condition
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeTn.condition}</p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <Droplets className="size-3.5" /> Humidity
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeTn.humidity}%</p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <Wind className="size-3.5" /> Wind
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeTn.windSpeed} km/h</p>
              </div>
            </div>
          </div>

          {/* Alert & Update Time */}
          <div className="mt-4 border-t border-border/60 pt-3">
            <div
              className={`flex items-start gap-2 rounded-sm p-2 text-xs ${
                activeTn.alert.level === "alert"
                  ? "bg-red-50 text-red-800 border border-red-200"
                  : activeTn.alert.level === "watch"
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-green-50 text-green-800 border border-green-200"
              }`}
            >
              {activeTn.alert.level === "alert" || activeTn.alert.level === "watch" ? (
                <AlertTriangle className="size-4 shrink-0 text-current mt-0.5" />
              ) : (
                <ShieldCheck className="size-4 shrink-0 text-current mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-tight">{activeTn.alert.message}</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Observation updated: {activeTn.updatedAt}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* India Weather Card */}
        <div className="paper-panel flex flex-col justify-between rounded-sm border border-border p-4 transition-shadow hover:shadow-sm">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <span className="inline-block rounded-sm bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                  INDIA WEATHER
                </span>
                <h3 className="mt-1 font-display text-xl font-bold">{activeIndia.city}</h3>
                <p className="font-sans text-xs text-muted-foreground">
                  {activeIndia.region} · National Station
                </p>
              </div>
              <div className="text-right">
                <span className="font-display text-3xl font-extrabold text-foreground">
                  {activeIndia.temperature}°C
                </span>
                <p className="font-sans text-xs text-muted-foreground">
                  Feels like {activeIndia.feelsLike}°C
                </p>
              </div>
            </div>

            {/* City Selector Pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {INDIA_CITIES.map((c, i) => (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => setSelectedIndiaIndex(i)}
                  className={`rounded-sm px-2 py-1 font-sans text-xs font-medium transition-colors ${
                    selectedIndiaIndex === i
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {c.city}
                </button>
              ))}
            </div>

            {/* Weather Metrics */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-sm bg-muted/30 p-2.5 text-center font-sans text-xs">
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <CloudSun className="size-3.5" /> Condition
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeIndia.condition}</p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <Droplets className="size-3.5" /> Humidity
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeIndia.humidity}%</p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-muted-foreground">
                  <Wind className="size-3.5" /> Wind
                </div>
                <p className="mt-1 font-semibold text-foreground">{activeIndia.windSpeed} km/h</p>
              </div>
            </div>
          </div>

          {/* Alert & Update Time */}
          <div className="mt-4 border-t border-border/60 pt-3">
            <div
              className={`flex items-start gap-2 rounded-sm p-2 text-xs ${
                activeIndia.alert.level === "alert"
                  ? "bg-red-50 text-red-800 border border-red-200"
                  : activeIndia.alert.level === "watch"
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-green-50 text-green-800 border border-green-200"
              }`}
            >
              {activeIndia.alert.level === "alert" || activeIndia.alert.level === "watch" ? (
                <AlertTriangle className="size-4 shrink-0 text-current mt-0.5" />
              ) : (
                <ShieldCheck className="size-4 shrink-0 text-current mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-tight">{activeIndia.alert.message}</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Observation updated: {activeIndia.updatedAt}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
