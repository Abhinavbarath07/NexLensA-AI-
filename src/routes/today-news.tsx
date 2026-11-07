import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, RefreshCcw, Search, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";

import type { Article, VerificationResult } from "@/lib/types";
import { latestNews, verifyClaim } from "@/lib/verify.functions";

const ARTICLE_CATEGORIES = [
  "General",
  "Science",
  "Sports",
  "Space",
  "World",
  "Politics",
  "Healthcare",
  "Stock Market",
  "Business",
  "Education",
] as const;

type Category = (typeof ARTICLE_CATEGORIES)[number];
type TamilCategory =
  | "அனைத்தும்"
  | "தமிழ்நாடு"
  | "இந்தியா"
  | "உலகம்"
  | "விளையாட்டு"
  | "கிரிக்கெட்"
  | "தொழில்நுட்பம்"
  | "வணிகம்";
type NewsView = "english" | "india-weather" | "tamil-weather";

type WeatherItem = {
  city: string;
  region: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  updatedAt: string;
};

type WeatherNewsItem = {
  title: string;
  source: string;
  summary: string;
  url: string;
  date: string;
};

type DailyArticle = {
  id: string;
  headline: string;
  source: string;
  date: string;
  publishedAt: string | null;
  category: Category;
  summary: string;
  image: string;
  content: string[];
  url: string;
};

export type TamilNewsItem = {
  id: string;
  headline: string;
  source: string;
  summary: string;
  date: string;
  category: TamilCategory | "Other";
  image: string;
  url: string;
};

const DEFAULT_NEWS_IMAGE =
  "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80";

export function normalizeNewsSummary(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyNewsCategory(headline: string, summary = "", source = ""): Category {
  const text = `${headline} ${summary} ${source}`.toLowerCase();

  if (
    /(space|astronomy|astronaut|isro|nasa|esa|chandrayaan|aditya-l1|gaganyaan|mangalyaan|artemis|james webb|hubble|mars rover|satellite launch|space mission|rocket launch|orbit|lunar)/i.test(
      text,
    )
  ) {
    return "Space";
  }

  if (
    /(health|healthcare|world health organization|disease|outbreak|epidemic|pandemic|vaccine|vaccination|clinical trial|medical|hospital|medicine|cdc|nhs|mayo clinic|icmr)/i.test(
      text,
    )
  ) {
    return "Healthcare";
  }

  if (
    /(science|scientific|research|study|scientist|laboratory|physics|biology|chemistry|discovery|clinical trial)/i.test(
      text,
    )
  ) {
    return "Science";
  }

  if (
    /(cricket|ipl|football|soccer|fifa|uefa|hockey|fih|tennis|badminton|formula 1|formula one|\bf1\b|kabaddi|olympic|athletics|match|tournament|league|wicket|goal|championship|grand prix|sport)/i.test(
      text,
    )
  ) {
    return "Sports";
  }

  if (
    /\b(?:stock market|share price|shares|stocks|sensex|nifty|indices|index|equity market|market rally|market plunge|market closes|market opens|ipo|bse|nse)\b/i.test(
      text,
    )
  ) {
    return "Stock Market";
  }

  if (
    /(education|school|university|college|student|students|exam|examination|ugc|cbse|nta|entrance test|curriculum|scholarship)/i.test(
      text,
    )
  ) {
    return "Education";
  }

  if (
    /(politic|election|parliament|legislature|president|prime minister|chief minister|government|minister|political party|campaign|polling|vote count)/i.test(
      text,
    )
  ) {
    return "Politics";
  }

  if (
    /(world|global|international|ukraine|gaza|israel|iran|china|russia|united nations|diplomacy|summit|sanctions)/i.test(
      text,
    )
  ) {
    return "World";
  }

  if (
    /(business|company|companies|economy|economic|trade|export|manufacturing|revenue|inflation|budget|bank|startup|profit|merger|rupee|dollar|finance)/i.test(
      text,
    )
  ) {
    return "Business";
  }
  if (
    /(bbc|guardian|al jazeera|dw|nytimes|new york times|reuters|associated press)/i.test(source)
  ) {
    return "World";
  }
  return "General";
}

function formatRelativePublishedTime(dateValue: string | null, now = Date.now()): string {
  if (!dateValue) {
    return "Time not reported";
  }

  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return "Time not reported";
  }

  const elapsedMinutes = Math.max(0, Math.floor((now - parsed.getTime()) / 60_000));
  if (elapsedMinutes < 1) return "Just now";
  if (elapsedMinutes < 60) return `${elapsedMinutes} minute${elapsedMinutes === 1 ? "" : "s"} ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours} hour${elapsedHours === 1 ? "" : "s"} ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays} day${elapsedDays === 1 ? "" : "s"} ago`;
}

function normalizeLiveNewsArticle(
  article: Article,
  selectedCategory: Category,
): DailyArticle | null {
  const headline = article.title?.trim();
  const url = article.url?.trim();
  const summary = normalizeNewsSummary(article.summary ?? "");

  if (!headline || !url || !/^https?:\/\//i.test(url)) {
    return null;
  }

  const inferredCategory = classifyNewsCategory(headline, summary, article.source);
  return {
    id: `${article.sourceId ?? article.source ?? "news"}-${headline}-${url}`,
    headline,
    source: article.source,
    date: formatRelativePublishedTime(article.publishedAt),
    publishedAt: article.publishedAt,
    category:
      selectedCategory === "General"
        ? inferredCategory
        : selectedCategory === "Science" && inferredCategory === "Space"
          ? "Space"
          : selectedCategory,
    summary,
    image: article.image || DEFAULT_NEWS_IMAGE,
    content: [summary],
    url,
  };
}

const INDIA_WEATHER_CITIES = [
  { city: "Delhi", lat: 28.6139, lon: 77.209 },
  { city: "Mumbai", lat: 19.076, lon: 72.8777 },
  { city: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  { city: "Kolkata", lat: 22.5726, lon: 88.3639 },
  { city: "Hyderabad", lat: 17.385, lon: 78.4867 },
  { city: "Chennai", lat: 13.0827, lon: 80.2707 },
] as const;

const TAMIL_NADU_WEATHER_CITIES = [
  { city: "Chennai", lat: 13.0827, lon: 80.2707 },
  { city: "Coimbatore", lat: 11.0168, lon: 76.9558 },
  { city: "Madurai", lat: 9.9252, lon: 78.1198 },
  { city: "Tiruchirappalli", lat: 10.7905, lon: 78.7047 },
  { city: "Salem", lat: 11.6643, lon: 78.146 },
] as const;

const INDIA_WEATHER_NEWS: WeatherNewsItem[] = [
  {
    title: "Monsoon surge expected across western and central India this week",
    source: "The Hindu",
    summary:
      "Meteorologists say strong moisture inflow will increase rainfall, cloud cover and cooler nights in several states.",
    url: "https://www.thehindu.com",
    date: "Today",
  },
  {
    title: "Heat easing in Delhi and NCR after overnight rain and cloud cover",
    source: "Times of India",
    summary:
      "The capital is seeing a mild dip in temperature as easterly winds bring cooler conditions and occasional showers.",
    url: "https://timesofindia.indiatimes.com",
    date: "Today",
  },
  {
    title: "Coastal states brace for gusty winds and short spells of heavy rain",
    source: "NDTV",
    summary:
      "Officials warn of possible disruption to transport and power supply as rain bands move across the coast.",
    url: "https://www.ndtv.com",
    date: "Today",
  },
];

const TAMIL_NADU_WEATHER_NEWS: WeatherNewsItem[] = [
  {
    title: "Chennai rain alerts continue as low-pressure system moves inland",
    source: "The Hindu Tamil",
    summary:
      "The city and surrounding districts are likely to see intermittent showers, cloudy skies and cooler evening temperatures.",
    url: "https://www.thehindu.com",
    date: "Today",
  },
  {
    title: "Coimbatore and Madurai expect humid conditions with scattered showers",
    source: "Dinakaran",
    summary:
      "Local weather departments expect patchy rainfall with moderate wind speeds and rising humidity over the next 24 hours.",
    url: "https://www.dinakaran.com",
    date: "Today",
  },
  {
    title: "Agriculture districts in Tamil Nadu track rainfall for better field conditions",
    source: "The New Indian Express",
    summary:
      "Farmers are monitoring cloud bursts and strong winds as a key factor in crop planning and irrigation needs.",
    url: "https://indianexpress.com",
    date: "Today",
  },
];

export function inferTamilCategory(headline: string): TamilCategory | "Other" {
  const value = headline.toLowerCase();

  if (/ipl|கிரிக்கெட்|cricket|விக்கெட்/.test(value)) {
    return "கிரிக்கெட்";
  }

  if (/சென்னை|தமிழ்நாடு|தமிழகம்|மதுரை|கோவை|தஞ்சாவூர்|மாவட்டம்/.test(value)) {
    return "தமிழ்நாடு";
  }

  if (/இந்தியா|புதுடெல்லி|மத்திய|குஜராத்|மும்பை|சென்னை/.test(value)) {
    return "இந்தியா";
  }

  if (/உலகம்|சர்வதேச|அமெரிக்கா|ஐரோப்பா|முன்னணி/.test(value)) {
    return "உலகம்";
  }

  if (/விளையாட்டு|டென்னிஸ்|கோப்பை|தடகளம்|சாம்பியன்|சுற்றுலா/.test(value)) {
    return "விளையாட்டு";
  }

  if (/ai|மொபைல்|செயற்கை|டிஜிட்டல்|தொழில்நுட்பம்|app|software/.test(value)) {
    return "தொழில்நுட்பம்";
  }

  if (/பங்கு|சந்தை|வணிகம்|முதலீடு|சிறு|கடன்|வர்த்தகம்/.test(value)) {
    return "வணிகம்";
  }

  return "Other";
}

export function dedupeTamilNewsItems(items: TamilNewsItem[]): TamilNewsItem[] {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = item.headline.trim().toLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function weatherCodeToLabel(code: number): string {
  const map: Record<number, string> = {
    0: "Clear sky",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Cloudy",
    45: "Foggy",
    48: "Foggy",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    56: "Freezing drizzle",
    57: "Heavy freezing drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    66: "Freezing rain",
    67: "Heavy freezing rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Rain showers",
    81: "Heavy showers",
    82: "Violent showers",
    85: "Snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm",
  };

  return map[code] ?? "Weather update";
}

async function fetchWeatherData(
  cities: readonly { city: string; lat: number; lon: number }[],
): Promise<WeatherItem[]> {
  const results = await Promise.all(
    cities.map(async ({ city, lat, lon }) => {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", String(lat));
      url.searchParams.set("longitude", String(lon));
      url.searchParams.set(
        "current",
        "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
      );
      url.searchParams.set("timezone", "auto");

      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as {
        current?: {
          temperature_2m?: number;
          apparent_temperature?: number;
          relative_humidity_2m?: number;
          wind_speed_10m?: number;
          weather_code?: number;
          time?: string;
        };
      };

      const current = payload.current;
      if (!current) {
        return null;
      }

      return {
        city,
        region: city === "Chennai" ? "Tamil Nadu" : city,
        temperature: Number(current.temperature_2m ?? 0),
        feelsLike: Number(current.apparent_temperature ?? current.temperature_2m ?? 0),
        humidity: Number(current.relative_humidity_2m ?? 0),
        windSpeed: Number(current.wind_speed_10m ?? 0),
        weatherCode: Number(current.weather_code ?? 0),
        updatedAt: current.time ?? new Date().toISOString(),
      };
    }),
  );

  return results.filter(Boolean) as WeatherItem[];
}

export const Route = createFileRoute("/today-news")({
  head: () => ({
    meta: [
      { title: "Today’s News — NexLensA AI" },
      {
        name: "description",
        content:
          "Browse today’s newspaper headlines, categories and stories in a clean newspaper-style layout.",
      },
    ],
  }),
  component: TodayNewsPage,
});

function TodayNewsPage() {
  const fetchLatest = useServerFn(latestNews);
  const [category, setCategory] = useState<Category>("General");
  const [newsView, setNewsView] = useState<NewsView>("english");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [englishLastUpdated, setEnglishLastUpdated] = useState<string>("");
  const [liveNews, setLiveNews] = useState<DailyArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [indiaWeather, setIndiaWeather] = useState<WeatherItem[]>([]);
  const [tamilWeather, setTamilWeather] = useState<WeatherItem[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const loadWeather = useCallback(async (mode: "india" | "tamil") => {
    setWeatherLoading(true);
    setWeatherError(null);

    try {
      const cities = mode === "india" ? INDIA_WEATHER_CITIES : TAMIL_NADU_WEATHER_CITIES;
      const data = await fetchWeatherData(cities);
      if (mode === "india") {
        setIndiaWeather(data);
      } else {
        setTamilWeather(data);
      }
    } catch {
      setWeatherError("Weather updates are temporarily unavailable. Please try again in a moment.");
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const loadLiveNews = useCallback(
    async (selectedCategory: Category = category) => {
      setNewsLoading(true);
      setNewsError(null);
      setLiveNews([]);

      try {
        const articles = await fetchLatest({ data: { topic: selectedCategory } });
        const normalized: DailyArticle[] = articles
          .map((article: Article) => normalizeLiveNewsArticle(article, selectedCategory))
          .filter((article): article is DailyArticle => Boolean(article));

        const deduped = normalized.filter((article, index, array) => {
          const key = `${article.headline.toLowerCase()}|${article.source.toLowerCase()}|${article.url}`;
          return (
            index ===
            array.findIndex(
              (candidate) =>
                `${candidate.headline.toLowerCase()}|${candidate.source.toLowerCase()}|${candidate.url}` ===
                key,
            )
          );
        });

        setLiveNews(deduped);
        setEnglishLastUpdated(new Date().toLocaleString("en-IN"));
      } catch {
        setNewsError(
          "Live news is temporarily unavailable right now. Please try again in a moment.",
        );
        setLiveNews([]);
      } finally {
        setNewsLoading(false);
      }
    },
    [category, fetchLatest],
  );

  useEffect(() => {
    void loadLiveNews();
    void loadWeather("india");
    void loadWeather("tamil");

    const intervalId = window.setInterval(
      () => {
        void loadLiveNews();
        void loadWeather("india");
        void loadWeather("tamil");
      },
      5 * 60 * 1000,
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [loadLiveNews, loadWeather]);

  const filteredArticles = useMemo(() => {
    const rawQuery = query.trim();
    const limit = category === "General" ? 12 : 8;
    if (!rawQuery) {
      return liveNews.slice(0, limit);
    }

    return searchTodayNewsArticles(liveNews, rawQuery, limit).slice(0, limit);
  }, [category, liveNews, query]);

  useEffect(() => {
    if (!filteredArticles.length) {
      setSelectedId("");
      return;
    }

    if (!filteredArticles.some((article) => article.id === selectedId)) {
      const firstArticle = filteredArticles[0];
      if (firstArticle) {
        setSelectedId(firstArticle.id);
      }
    }
  }, [filteredArticles, selectedId]);

  const selectedArticle = filteredArticles.find((article) => article.id === selectedId) ?? null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="paper-panel rounded-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="kicker">Daily briefing</p>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-5xl">Today’s News</h1>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            <ArrowLeft className="size-4" /> Back to dashboard
          </Link>
        </div>

        <div className="mt-6 space-y-5">
          <section
            aria-labelledby="news-categories-heading"
            className="border-t border-border pt-5"
          >
            <h2
              id="news-categories-heading"
              className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              News Categories
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              {ARTICLE_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setCategory(item);
                    setNewsView("english");
                  }}
                  aria-pressed={category === item && newsView === "english"}
                  className={`min-h-10 rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                    category === item && newsView === "english"
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-background hover:bg-muted"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="weather-heading" className="border-t border-border pt-5">
            <h2
              id="weather-heading"
              className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Weather
            </h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setNewsView("india-weather")}
                aria-pressed={newsView === "india-weather"}
                className={`min-h-10 rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                  newsView === "india-weather"
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                India Weather
              </button>
              <button
                type="button"
                onClick={() => setNewsView("tamil-weather")}
                aria-pressed={newsView === "tamil-weather"}
                className={`min-h-10 rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                  newsView === "tamil-weather"
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                Tamil Nadu Weather
              </button>
            </div>
          </section>

          <section aria-label="Search Today News" className="border-t border-border pt-5">
            <label
              htmlFor="today-news-search"
              className="mb-2 block font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Search News
            </label>
            <div className="relative w-full max-w-2xl">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="today-news-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search topics, events, people, publications, or years"
                className="min-h-11 w-full min-w-0 rounded-sm border border-input bg-background py-2.5 pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-ring md:text-sm"
              />
            </div>
          </section>
        </div>
      </section>

      {newsView === "india-weather" ? (
        <section className="paper-panel mt-6 rounded-sm p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="kicker">India Weather</p>
              <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                Live India weather updates
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadWeather("india")}
              className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <RefreshCcw className={`size-4 ${weatherLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {weatherError ? (
            <div className="mt-6 rounded-sm border border-dashed border-amber-500/40 bg-amber-500/5 p-6 text-sm text-amber-700">
              {weatherError}
            </div>
          ) : weatherLoading && indiaWeather.length === 0 ? (
            <div className="mt-6 rounded-sm border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              Loading India weather updates...
            </div>
          ) : (
            <div className="mt-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {indiaWeather.map((item) => (
                  <article
                    key={item.city}
                    className="rounded-sm border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-xl">{item.city}</p>
                        <p className="text-xs text-muted-foreground">{item.region}</p>
                      </div>
                      <span className="rounded-sm bg-muted px-2 py-1 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                        {weatherCodeToLabel(item.weatherCode)}
                      </span>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-display text-4xl leading-none">
                          {Math.round(item.temperature)}°C
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Feels like {Math.round(item.feelsLike)}°C
                        </p>
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        <p>Humidity {item.humidity}%</p>
                        <p>Wind {Math.round(item.windSpeed)} km/h</p>
                      </div>
                    </div>
                    <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      Updated{" "}
                      {new Date(item.updatedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </article>
                ))}
              </div>

              <div className="mt-8 border-t border-border pt-6">
                <p className="kicker">Weather news</p>
                <h3 className="mt-1 font-display text-2xl">Related India weather articles</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {INDIA_WEATHER_NEWS.map((article) => (
                    <article
                      key={article.title}
                      className="rounded-sm border border-border bg-background p-4"
                    >
                      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {article.source}
                      </p>
                      <h4 className="mt-2 font-display text-lg leading-snug">{article.title}</h4>
                      <p className="mt-2 text-xs text-muted-foreground">{article.date}</p>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        {article.summary}
                      </p>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                      >
                        Read Article <ExternalLink className="size-4" />
                      </a>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      ) : newsView === "tamil-weather" ? (
        <section className="paper-panel mt-6 rounded-sm p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="kicker">Tamil Nadu Weather</p>
              <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                Tamil Nadu live weather updates
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadWeather("tamil")}
              className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <RefreshCcw className={`size-4 ${weatherLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {weatherError ? (
            <div className="mt-6 rounded-sm border border-dashed border-amber-500/40 bg-amber-500/5 p-6 text-sm text-amber-700">
              {weatherError}
            </div>
          ) : weatherLoading && tamilWeather.length === 0 ? (
            <div className="mt-6 rounded-sm border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              Loading Tamil Nadu weather updates...
            </div>
          ) : (
            <div className="mt-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {tamilWeather.map((item) => (
                  <article
                    key={item.city}
                    className="rounded-sm border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-xl">{item.city}</p>
                        <p className="text-xs text-muted-foreground">Tamil Nadu</p>
                      </div>
                      <span className="rounded-sm bg-muted px-2 py-1 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                        {weatherCodeToLabel(item.weatherCode)}
                      </span>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-display text-4xl leading-none">
                          {Math.round(item.temperature)}°C
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Feels like {Math.round(item.feelsLike)}°C
                        </p>
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        <p>Humidity {item.humidity}%</p>
                        <p>Wind {Math.round(item.windSpeed)} km/h</p>
                      </div>
                    </div>
                    <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      Updated{" "}
                      {new Date(item.updatedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </article>
                ))}
              </div>

              <div className="mt-8 border-t border-border pt-6">
                <p className="kicker">Weather news</p>
                <h3 className="mt-1 font-display text-2xl">Related Tamil Nadu weather articles</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {TAMIL_NADU_WEATHER_NEWS.map((article) => (
                    <article
                      key={article.title}
                      className="rounded-sm border border-border bg-background p-4"
                    >
                      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {article.source}
                      </p>
                      <h4 className="mt-2 font-display text-lg leading-snug">{article.title}</h4>
                      <p className="mt-2 text-xs text-muted-foreground">{article.date}</p>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        {article.summary}
                      </p>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                      >
                        Read Article <ExternalLink className="size-4" />
                      </a>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      ) : newsLoading ? (
        <section className="paper-panel mt-6 rounded-sm p-8 text-center text-sm text-muted-foreground">
          Loading the latest top headlines from trusted news sources...
        </section>
      ) : newsError ? (
        <section className="paper-panel mt-6 rounded-sm border border-dashed border-amber-500/40 bg-amber-500/5 p-6 text-sm text-amber-700">
          {newsError}
        </section>
      ) : !filteredArticles.length ? (
        <section className="paper-panel mt-6 rounded-sm p-8 text-center">
          <p className="font-display text-2xl">
            {query.trim()
              ? "No sufficiently relevant articles found for this search."
              : "No updates right now"}
          </p>
          {query.trim() ? (
            <p className="mt-2 text-muted-foreground">
              Try a more specific topic, publication name, event, or date.
            </p>
          ) : null}
        </section>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_1.35fr]">
          <div className="paper-panel col-span-full flex flex-col gap-2 rounded-sm p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="kicker">Top current stories</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Fresh headlines from reliable, established news outlets.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <RefreshCcw className={`size-3.5 ${newsLoading ? "animate-spin" : ""}`} />
              <span>Last updated: {englishLastUpdated || "Loading..."}</span>
            </div>
          </div>
          <div className="space-y-3">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className={`paper-panel rounded-sm p-3 transition-colors ${
                  selectedArticle?.id === article.id
                    ? "border-accent bg-accent/5"
                    : "hover:bg-muted"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(article.id)}
                  className="block w-full text-left"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={article.image}
                      alt={article.headline}
                      className="hidden h-20 w-24 rounded-sm object-cover sm:block"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        <span>{article.category}</span>
                        <span>•</span>
                        <span>{article.source}</span>
                      </div>
                      <h2 className="font-display text-lg leading-tight">{article.headline}</h2>
                      <p className="mt-2 text-xs text-muted-foreground">{article.date}</p>
                      {article.summary ? (
                        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                          {article.summary}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 inline-flex items-center gap-1 font-sans text-sm font-semibold text-accent hover:underline"
                >
                  Open original article <ExternalLink className="size-3.5" />
                </a>
              </article>
            ))}
          </div>

          <article className="paper-panel rounded-sm p-5">
            {selectedArticle ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="kicker">{selectedArticle.category}</span>
                  <span className="text-xs text-muted-foreground">{selectedArticle.date}</span>
                </div>

                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.headline}
                  className="mt-4 h-64 w-full rounded-sm object-cover"
                />

                <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span>{selectedArticle.source}</span>
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="size-3.5" /> Today’s briefing
                  </span>
                </div>

                <h2 className="mt-3 font-display text-3xl leading-tight">
                  {selectedArticle.headline}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  {selectedArticle.summary}
                </p>

                <div className="mt-5 space-y-4 text-[15px] leading-7 text-foreground/90">
                  {selectedArticle.content.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                <a
                  href={selectedArticle.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
                >
                  Read full article <ExternalLink className="size-4" />
                </a>
              </>
            ) : (
              <div className="flex h-full min-h-80 items-center justify-center text-center text-muted-foreground">
                Select a story to read the full article.
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SEARCH_STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "about",
  "from",
  "into",
  "this",
  "that",
  "news",
  "latest",
  "today",
  "yesterday",
  "stories",
  "story",
  "headlines",
  "headline",
  "article",
  "articles",
  "report",
  "reports",
  "current",
  "live",
  "search",
  "find",
  "show",
  "view",
  "results",
  "result",
  "related",
  "vs",
  "of",
  "on",
  "in",
  "unrelated",
  "completely",
  "local",
  "general",
  "latest",
]);

const GENERIC_QUERY_WORDS = new Set([
  "unrelated",
  "completely",
  "local",
  "general",
  "latest",
  "story",
  "stories",
  "headline",
  "headlines",
  "article",
  "articles",
  "report",
  "reports",
]);

const SEARCH_SOURCE_ALIASES: Array<{ pattern: RegExp; source: string }> = [
  { pattern: /\bthe hindu\b/i, source: "The Hindu" },
  { pattern: /\b(times of india|toi)\b/i, source: "Times of India" },
  { pattern: /\bhindustan times\b/i, source: "Hindustan Times" },
  { pattern: /\bthe indian express\b|\bindian express\b/i, source: "The Indian Express" },
  { pattern: /\bndtv\b/i, source: "NDTV" },
  { pattern: /\breuters\b/i, source: "Reuters" },
  { pattern: /\bbbc\b/i, source: "BBC" },
  { pattern: /\bal jazeera\b/i, source: "Al Jazeera" },
  { pattern: /\bdinamalar\b/i, source: "Dinamalar" },
  { pattern: /\bdinathanthi\b|\bdina thanthi\b/i, source: "Daily Thanthi" },
  { pattern: /\bdinamani\b/i, source: "Dinamani" },
  { pattern: /\bmaalaimalar\b/i, source: "Maalai Malar" },
  { pattern: /\bcricbuzz\b/i, source: "Cricbuzz" },
  { pattern: /\bespncricinfo\b|\bespn cricinfo\b/i, source: "ESPNcricinfo" },
];

function extractRequestedYear(value: string): number | null {
  const match = value.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
  const yearText = match?.[1];
  return yearText ? Number.parseInt(yearText, 10) : null;
}

function detectRequestedSource(value: string): string | null {
  const normalized = normalizeSearchText(value);
  for (const item of SEARCH_SOURCE_ALIASES) {
    if (item.pattern.test(normalized)) {
      return item.source;
    }
  }
  return null;
}

function extractYearFromArticleDate(article: DailyArticle): number | null {
  const raw = article.publishedAt ?? article.date;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.getUTCFullYear();
}

export function searchTodayNewsArticles(
  articles: DailyArticle[],
  query: string,
  limit = 12,
): DailyArticle[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return articles.slice(0, limit);
  }

  const normalized = normalizeSearchText(trimmed);
  const requestedSource = detectRequestedSource(trimmed);
  const requestedYear = extractRequestedYear(trimmed);
  const queryTokens = normalized
    .split(/\s+/)
    .filter(
      (token) =>
        token.length > 2 && !SEARCH_STOP_WORDS.has(token) && !GENERIC_QUERY_WORDS.has(token),
    )
    .filter((token) => {
      if (!requestedSource) return true;
      return !token.includes(requestedSource.toLowerCase().replace(/\s+/g, ""));
    });

  if (!queryTokens.length && !requestedSource) {
    return [];
  }

  if (requestedSource && !queryTokens.length) {
    return articles
      .filter((article) => article.source.toLowerCase().includes(requestedSource.toLowerCase()))
      .slice(0, limit);
  }

  const ranked = articles
    .map((article) => {
      const headline = article.headline.toLowerCase();
      const summary = article.summary.toLowerCase();
      const sourceName = article.source.toLowerCase();
      const haystack = `${headline} ${summary} ${sourceName}`;
      let score = 0;

      if (requestedSource) {
        if (sourceName === requestedSource.toLowerCase()) {
          score += 40;
        } else if (sourceName.includes(requestedSource.toLowerCase())) {
          score += 30;
        } else {
          score -= 30;
        }
      }

      if (requestedYear) {
        const articleYear = extractYearFromArticleDate(article);
        if (articleYear === requestedYear) {
          score += 28;
        } else if (articleYear) {
          score -= 8;
        }
      }

      for (const token of queryTokens) {
        if (headline.includes(token)) {
          score += 18;
        } else if (summary.includes(token)) {
          score += 10;
        } else if (sourceName.includes(token)) {
          score += 8;
        }
      }

      if (headline.includes(normalized) || summary.includes(normalized)) {
        score += 20;
      }

      return { article, score, haystack };
    })
    .filter(({ score, article, haystack }) => {
      const hasQueryTerms = queryTokens.some((token) => haystack.includes(token));
      if (requestedSource) {
        const sourceMatch = article.source.toLowerCase().includes(requestedSource.toLowerCase());
        return sourceMatch ? score >= 18 || hasQueryTerms : score >= 26 && hasQueryTerms;
      }
      return score >= 18 || (hasQueryTerms && score >= 10);
    })
    .sort((left, right) => right.score - left.score)
    .map(({ article }) => article);

  const unique = new Map<string, DailyArticle>();
  for (const article of ranked) {
    const key = `${article.source}:${article.headline}`.toLowerCase();
    if (!unique.has(key)) {
      unique.set(key, article);
    }
  }

  return [...unique.values()].slice(0, limit);
}
