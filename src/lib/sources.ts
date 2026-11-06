export type Topic =
  | "general"
  | "india"
  | "world"
  | "sports"
  | "cricket"
  | "business"
  | "technology"
  | "cinema"
  | "tamil";

export type NewsSource = {
  id: string;
  name: string;
  group:
    "Indian News" | "World News" | "Tamil News" | "Cricket & Sports" | "Business" | "Fact Check";
  site: string;
  feeds: Partial<Record<Topic, string[]>>;
  topics: Topic[];
};

export const SOURCES: NewsSource[] = [
  {
    id: "bbcworld",
    name: "BBC News World",
    group: "World News",
    site: "https://www.bbc.com/news/world",
    topics: ["world", "general"],
    feeds: {
      world: ["http://feeds.bbci.co.uk/news/world/rss.xml"],
      general: ["http://feeds.bbci.co.uk/news/rss.xml"],
    },
  },
  {
    id: "guardianworld",
    name: "The Guardian World",
    group: "World News",
    site: "https://www.theguardian.com/world",
    topics: ["world", "general"],
    feeds: {
      world: ["https://www.theguardian.com/world/rss"],
      general: ["https://www.theguardian.com/international/rss"],
    },
  },
  {
    id: "aljazeera",
    name: "Al Jazeera English",
    group: "World News",
    site: "https://www.aljazeera.com",
    topics: ["world", "general"],
    feeds: {
      world: ["https://www.aljazeera.com/xml/rss/all.xml"],
      general: ["https://www.aljazeera.com/xml/rss/all.xml"],
    },
  },
  {
    id: "dwworld",
    name: "DW World News",
    group: "World News",
    site: "https://www.dw.com",
    topics: ["world", "general"],
    feeds: {
      world: ["https://rss.dw.com/rdf/rss-en-world"],
      general: ["https://rss.dw.com/rdf/rss-en-all"],
    },
  },
  {
    id: "nytworld",
    name: "New York Times World",
    group: "World News",
    site: "https://www.nytimes.com/section/world",
    topics: ["world", "general"],
    feeds: {
      world: ["https://rss.nytimes.com/services/xml/rss/nyt/World.xml"],
      general: ["https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml"],
    },
  },
  {
    id: "cnnworld",
    name: "CNN",
    group: "World News",
    site: "https://edition.cnn.com/",
    topics: ["world"],
    feeds: {
      world: [
        "https://news.google.com/rss/search?q=site%3Aedition.cnn.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "skynewsworld",
    name: "Sky News",
    group: "World News",
    site: "https://news.sky.com/",
    topics: ["world"],
    feeds: {
      world: [
        "https://news.google.com/rss/search?q=site%3Anews.sky.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "who-official",
    name: "WHO (official)",
    group: "World News",
    site: "https://www.who.int/",
    topics: ["general"],
    feeds: {
      general: ["https://news.google.com/rss/search?q=site%3Awho.int&hl=en-IN&gl=IN&ceid=IN%3Aen"],
      world: ["https://news.google.com/rss/search?q=site%3Awho.int&hl=en-IN&gl=IN&ceid=IN%3Aen"],
    },
  },
  {
    id: "nasa-official",
    name: "NASA (official)",
    group: "World News",
    site: "https://www.nasa.gov/",
    topics: ["general"],
    feeds: {
      general: ["https://news.google.com/rss/search?q=site%3Anasa.gov&hl=en-IN&gl=IN&ceid=IN%3Aen"],
      technology: [
        "https://news.google.com/rss/search?q=site%3Anasa.gov&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "toi",
    name: "Times of India",
    group: "Indian News",
    site: "https://timesofindia.indiatimes.com",
    topics: ["general", "india", "world", "cricket", "business", "technology", "cinema"],
    feeds: {
      general: ["https://timesofindia.indiatimes.com/rssfeedstopstories.cms"],
      india: ["https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms"],
      world: ["https://timesofindia.indiatimes.com/rssfeeds/296589292.cms"],
      cricket: ["https://timesofindia.indiatimes.com/rssfeeds/54829575.cms"],
      business: ["https://timesofindia.indiatimes.com/rssfeeds/1898055.cms"],
      technology: ["https://timesofindia.indiatimes.com/rssfeeds/66949542.cms"],
      cinema: ["https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms"],
    },
  },
  {
    id: "indiatoday",
    name: "India Today",
    group: "Indian News",
    site: "https://www.indiatoday.in",
    topics: ["general", "india", "world", "cricket", "business"],
    feeds: {
      general: ["https://www.indiatoday.in/rss/home"],
      india: ["https://www.indiatoday.in/rss/1206578"],
      world: ["https://www.indiatoday.in/rss/1206584"],
      cricket: ["https://www.indiatoday.in/rss/1206550"],
      business: ["https://www.indiatoday.in/rss/1206514"],
    },
  },
  {
    id: "ht",
    name: "Hindustan Times",
    group: "Indian News",
    site: "https://www.hindustantimes.com",
    topics: ["general", "india", "world", "cricket", "business", "technology", "cinema"],
    feeds: {
      general: ["https://www.hindustantimes.com/feeds/rss/home/rssfeed.xml"],
      india: ["https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml"],
      world: ["https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml"],
      cricket: ["https://www.hindustantimes.com/feeds/rss/cricket/rssfeed.xml"],
      business: ["https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml"],
      technology: ["https://www.hindustantimes.com/feeds/rss/technology/rssfeed.xml"],
      cinema: ["https://www.hindustantimes.com/feeds/rss/entertainment/rssfeed.xml"],
    },
  },
  {
    id: "thehindu",
    name: "The Hindu",
    group: "Indian News",
    site: "https://www.thehindu.com",
    topics: ["general", "india", "world", "cricket", "business", "tamil"],
    feeds: {
      general: ["https://www.thehindu.com/news/national/feeder/default.rss"],
      india: ["https://www.thehindu.com/news/national/feeder/default.rss"],
      world: ["https://www.thehindu.com/news/international/feeder/default.rss"],
      cricket: ["https://www.thehindu.com/sport/cricket/feeder/default.rss"],
      business: ["https://www.thehindu.com/business/feeder/default.rss"],
      tamil: ["https://www.thehindu.com/news/national/tamil-nadu/feeder/default.rss"],
    },
  },
  {
    id: "ie",
    name: "The Indian Express",
    group: "Indian News",
    site: "https://indianexpress.com",
    topics: ["general", "india", "world", "cricket", "business", "technology", "tamil"],
    feeds: {
      general: ["https://indianexpress.com/feed/"],
      india: ["https://indianexpress.com/section/india/feed/"],
      world: ["https://indianexpress.com/section/world/feed/"],
      cricket: ["https://indianexpress.com/section/sports/cricket/feed/"],
      business: ["https://indianexpress.com/section/business/feed/"],
      technology: ["https://indianexpress.com/section/technology/feed/"],
      tamil: ["https://indianexpress.com/section/cities/chennai/feed/"],
    },
  },
  {
    id: "ndtv",
    name: "NDTV",
    group: "Indian News",
    site: "https://www.ndtv.com",
    topics: ["general", "india", "world", "cricket", "business"],
    feeds: {
      general: ["https://feeds.feedburner.com/ndtvnews-top-stories"],
      india: ["https://feeds.feedburner.com/ndtvnews-india-news"],
      world: ["https://feeds.feedburner.com/ndtvnews-world-news"],
      cricket: ["https://feeds.feedburner.com/ndtvsports-cricket"],
      business: ["https://feeds.feedburner.com/ndtvprofit-latest"],
    },
  },
  {
    id: "news18",
    name: "News18 / CNN-News18",
    group: "Indian News",
    site: "https://www.news18.com",
    topics: ["general", "india", "world", "cricket", "business", "technology"],
    feeds: {},
  },
  {
    id: "dh",
    name: "Deccan Herald",
    group: "Indian News",
    site: "https://www.deccanherald.com",
    topics: ["general", "india", "world", "business"],
    feeds: {},
  },
  {
    id: "telegraph",
    name: "The Telegraph India",
    group: "Indian News",
    site: "https://www.telegraphindia.com",
    topics: ["general", "india"],
    feeds: {},
  },
  {
    id: "bs",
    name: "Business Standard",
    group: "Business",
    site: "https://www.business-standard.com",
    topics: ["business", "general", "india"],
    feeds: {},
  },
  {
    id: "fe",
    name: "Financial Express",
    group: "Business",
    site: "https://www.financialexpress.com",
    topics: ["business", "general"],
    feeds: {},
  },
  {
    id: "tribune",
    name: "The Tribune India",
    group: "Indian News",
    site: "https://www.tribuneindia.com",
    topics: ["general", "india"],
    feeds: {},
  },
  {
    id: "dc",
    name: "Deccan Chronicle",
    group: "Indian News",
    site: "https://www.deccanchronicle.com",
    topics: ["general", "india", "tamil"],
    feeds: {},
  },
  {
    id: "firstpost",
    name: "Firstpost",
    group: "Indian News",
    site: "https://www.firstpost.com",
    topics: ["general", "india", "world", "business", "technology"],
    feeds: {},
  },
  {
    id: "statesman",
    name: "The Statesman",
    group: "Indian News",
    site: "https://www.thestatesman.com",
    topics: ["general", "india"],
    feeds: {},
  },
  {
    id: "outlookindia",
    name: "Outlook India",
    group: "Indian News",
    site: "https://www.outlookindia.com/",
    topics: ["general", "india"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Aoutlookindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      india: [
        "https://news.google.com/rss/search?q=site%3Aoutlookindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "midday",
    name: "Mid-day",
    group: "Indian News",
    site: "https://www.mid-day.com/",
    topics: ["general", "india"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Amid-day.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      india: [
        "https://news.google.com/rss/search?q=site%3Amid-day.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "isro-official",
    name: "ISRO (official)",
    group: "Indian News",
    site: "https://www.isro.gov.in/",
    topics: ["general"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Aisro.gov.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      technology: [
        "https://news.google.com/rss/search?q=site%3Aisro.gov.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "rbi-official",
    name: "RBI (official)",
    group: "Indian News",
    site: "https://www.rbi.org.in/",
    topics: ["general"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Arbi.org.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Arbi.org.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "mint",
    name: "Mint",
    group: "Business",
    site: "https://www.livemint.com/",
    topics: ["general", "india", "business"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Alivemint.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      india: [
        "https://news.google.com/rss/search?q=site%3Alivemint.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Alivemint.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "economictimes",
    name: "The Economic Times",
    group: "Business",
    site: "https://economictimes.indiatimes.com/",
    topics: ["business", "india"],
    feeds: {
      business: [
        "https://news.google.com/rss/search?q=site%3Aeconomictimes.indiatimes.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      india: [
        "https://news.google.com/rss/search?q=site%3Aeconomictimes.indiatimes.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "dinakaran",
    name: "Dinakaran",
    group: "Tamil News",
    site: "https://www.dinakaran.com/",
    topics: ["tamil"],
    feeds: {
      tamil: [
        "https://news.google.com/rss/search?q=site%3Adinakaran.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "hindutamil",
    name: "Hindu Tamil Thisai",
    group: "Tamil News",
    site: "https://www.hindutamil.in/",
    topics: ["tamil"],
    feeds: {
      tamil: [
        "https://news.google.com/rss/search?q=site%3Ahindutamil.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "puthiyathalaimurai",
    name: "Puthiya Thalaimurai",
    group: "Tamil News",
    site: "https://www.puthiyathalaimurai.com/",
    topics: ["tamil"],
    feeds: {
      tamil: [
        "https://news.google.com/rss/search?q=site%3Aputhiyathalaimurai.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "anandavikatan",
    name: "Ananda Vikatan",
    group: "Tamil News",
    site: "https://www.vikatan.com/",
    topics: ["tamil"],
    feeds: {
      tamil: [
        "https://news.google.com/rss/search?q=site%3Avikatan.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "dinamalar",
    name: "Dinamalar",
    group: "Tamil News",
    site: "https://www.dinamalar.com",
    topics: ["tamil", "general"],
    feeds: {},
  },
  {
    id: "thanthi",
    name: "Thanthi TV / Daily Thanthi",
    group: "Tamil News",
    site: "https://www.dailythanthi.com",
    topics: ["tamil"],
    feeds: {},
  },
  {
    id: "dinamani",
    name: "Dinamani",
    group: "Tamil News",
    site: "https://www.dinamani.com",
    topics: ["tamil"],
    feeds: {},
  },
  {
    id: "maalaimalar",
    name: "Maalaimalar",
    group: "Tamil News",
    site: "https://www.maalaimalar.com",
    topics: ["tamil"],
    feeds: {},
  },
  {
    id: "cricbuzz",
    name: "Cricbuzz",
    group: "Cricket & Sports",
    site: "https://www.cricbuzz.com",
    topics: ["cricket"],
    feeds: {},
  },
  {
    id: "espncricinfo",
    name: "ESPNcricinfo",
    group: "Cricket & Sports",
    site: "https://www.espncricinfo.com",
    topics: ["cricket"],
    feeds: {
      cricket: ["https://www.espncricinfo.com/rss/content/story/feeds/0.xml"],
    },
  },
  {
    id: "sportstar",
    name: "Sportstar (The Hindu)",
    group: "Cricket & Sports",
    site: "https://sportstar.thehindu.com/",
    topics: ["cricket"],
    feeds: {
      cricket: [
        "https://news.google.com/rss/search?q=site%3Asportstar.thehindu.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bbcsportcricket",
    name: "BBC Sport Cricket",
    group: "Cricket & Sports",
    site: "https://www.bbc.com/sport/cricket",
    topics: ["cricket"],
    feeds: {
      cricket: [
        "https://news.google.com/rss/search?q=site%3Abbc.com%2Fsport%2Fcricket&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bcci-official",
    name: "BCCI (official)",
    group: "Cricket & Sports",
    site: "https://www.bcci.tv/",
    topics: ["cricket"],
    feeds: {
      cricket: ["https://news.google.com/rss/search?q=site%3Abcci.tv&hl=en-IN&gl=IN&ceid=IN%3Aen"],
    },
  },
  {
    id: "ipl-official",
    name: "IPL (official)",
    group: "Cricket & Sports",
    site: "https://www.iplt20.com/",
    topics: ["cricket"],
    feeds: {
      cricket: [
        "https://news.google.com/rss/search?q=site%3Aiplt20.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "icc-official",
    name: "ICC (official)",
    group: "Cricket & Sports",
    site: "https://www.icc-cricket.com/",
    topics: ["cricket"],
    feeds: {
      cricket: [
        "https://news.google.com/rss/search?q=site%3Aicc-cricket.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "factly",
    name: "Factly",
    group: "Fact Check",
    site: "https://factly.in",
    topics: ["general", "india"],
    feeds: {},
  },
  {
    id: "boomlive",
    name: "BOOM Live",
    group: "Fact Check",
    site: "https://www.boomlive.in",
    topics: ["general", "india"],
    feeds: {},
  },
  {
    id: "pibfactcheck",
    name: "PIB Fact Check",
    group: "Fact Check",
    site: "https://pib.gov.in",
    topics: ["general", "india"],
    feeds: {},
  },
];

export const SOURCE_GROUPS = [
  "Indian News",
  "World News",
  "Tamil News",
  "Cricket & Sports",
  "Business",
  "Fact Check",
] as const;

export const TOPIC_LABELS: Record<Topic, string> = {
  general: "📰 General",
  india: "🇮🇳 India",
  world: "🌍 World",
  sports: "🏆 Sports",
  cricket: "🏏 Cricket",
  business: "💼 Business",
  technology: "🌐 Technology",
  cinema: "🎬 Cinema",
  tamil: "📰 Tamil News",
};

/** Keyword-based topic detection. */
export function detectTopic(text: string): Topic {
  const t = text.toLowerCase();
  const has = (words: string[]) => words.some((w) => t.includes(w));

  if (
    has([
      "cricket",
      "wicket",
      "odi",
      "test match",
      " t20",
      "ipl",
      "bcci",
      "batsman",
      "bowler",
      "innings",
      "kohli",
      "rohit",
      "world cup",
      "asia cup",
      "runs",
      "match",
      "squad",
      "captain",
      "series win",
      "stadium",
      "century",
    ])
  )
    return "cricket";
  if (/[\u0B80-\u0BFF]/.test(text)) return "tamil";
  if (has(["tamil nadu", "chennai", "madurai", "coimbatore", "stalin", "dmk", "aiadmk", "tamil"]))
    return "tamil";
  if (
    has([
      "ukraine",
      "gaza",
      "israel",
      "iran",
      "white house",
      "washington",
      "united nations",
      "nato",
      "kremlin",
      "beijing",
      "tokyo",
      "london",
      "paris",
      "zelensky",
      "putin",
      "biden",
      "trump",
      "global news",
      "world news",
      "international",
    ])
  )
    return "world";
  if (
    has([
      "stock",
      "sensex",
      "nifty",
      "rupee",
      "gdp",
      "inflation",
      "rbi",
      "ipo",
      "market",
      "company",
      "profit",
      "revenue",
      "budget",
      "tax",
    ])
  )
    return "business";
  if (
    has([
      "ai ",
      "artificial intelligence",
      "smartphone",
      "app ",
      "software",
      "chip",
      "tech",
      "startup",
      "google",
      "apple",
      "microsoft",
    ])
  )
    return "technology";
  if (
    has([
      "movie",
      "movies",
      "film",
      "cinema",
      "theatre",
      "theater",
      "actor",
      "actress",
      "bollywood",
      "tollywood",
      "kollywood",
      "box office",
      "trailer",
      "release",
      "song",
      "festival",
      "award show",
    ])
  )
    return "cinema";
  if (has(["india", "delhi", "modi", "parliament", "supreme court", "mumbai", "bengaluru"]))
    return "india";
  return "general";
}

export function buildClaimHints(claim: string): string {
  const clean = claim.trim();
  if (!clean) return "";

  const topic = detectTopic(clean);
  const yearMatch = clean.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
  const year = yearMatch?.[1];
  const isHistorical = year ? Number.parseInt(year, 10) < new Date().getFullYear() : false;
  const sportHints =
    topic === "cricket"
      ? "sports; cricket; verify using official tournament, team, league, and specialist sources such as Cricbuzz and ESPNcricinfo; prefer the exact event and year"
      : topic === "sports"
        ? "sports; verify using official leagues, teams, tournaments, and established sports sources such as Cricbuzz and ESPNcricinfo; prefer the exact event and year"
        : "general factual claim; verify using established news organizations";

  if (isHistorical && year) {
    return `${sportHints}; historical verification; use the exact event/year ${year} and do not treat unrelated current coverage as evidence`;
  }

  return sportHints;
}

/** Sources ordered by relevance for a topic. */
export function sourcesForTopic(topic: Topic): NewsSource[] {
  const preferredIds: Record<Topic, string[]> = {
    general: [],
    india: [],
    world: ["bbcworld", "guardianworld", "aljazeera", "dwworld", "nytworld"],
    sports: ["cricbuzz", "espncricinfo", "toi", "indiatoday", "ht"],
    cricket: ["cricbuzz", "espncricinfo"],
    business: [],
    technology: [],
    cinema: ["toi", "indiatoday", "ht"],
    tamil: ["dinamalar", "thanthi", "dinamani", "maalaimalar"],
  };
  const primary = SOURCES.filter(
    (source) =>
      source.feeds[topic]?.length ||
      (topic === "sports" &&
        (source.feeds.cricket?.length ||
          source.feeds.general?.length ||
          source.feeds.india?.length)) ||
      (source.topics.includes(topic) && preferredIds[topic].includes(source.id)),
  );

  const withPriority = [...primary].sort((a, b) => {
    const aIndex = preferredIds[topic].indexOf(a.id);
    const bIndex = preferredIds[topic].indexOf(b.id);
    if (aIndex !== bIndex) return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
    return 0;
  });

  const fallback = SOURCES.filter(
    (s) => !withPriority.includes(s) && (s.feeds.general?.length || s.feeds.india?.length),
  );
  return [...withPriority, ...fallback.slice(0, 4)];
}
