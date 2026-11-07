export type Topic =
  | "general"
  | "india"
  | "world"
  | "sports"
  | "cricket"
  | "business"
  | "technology"
  | "cinema"
  | "science"
  | "football"
  | "hockey"
  | "otherSports"
  | "health"
  | "politics"
  | "stockMarket"
  | "education"
  | "tamil";

export type NewsSource = {
  id: string;
  name: string;
  group:
    | "Indian News"
    | "World News"
    | "Tamil News"
    | "Cricket & Sports"
    | "Business"
    | "Fact Check"
    | "Cinema"
    | "Science & Space"
    | "Football"
    | "Hockey"
    | "Other Sports"
    | "Health"
    | "Politics"
    | "Stock Market"
    | "Education";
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
    id: "nasa-official",
    name: "NASA (official)",
    group: "World News",
    site: "https://www.nasa.gov/",
    topics: ["general", "science"],
    feeds: {
      general: ["https://news.google.com/rss/search?q=site%3Anasa.gov&hl=en-IN&gl=IN&ceid=IN%3Aen"],
      technology: [
        "https://news.google.com/rss/search?q=site%3Anasa.gov&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      science: ["https://news.google.com/rss/search?q=site%3Anasa.gov&hl=en-IN&gl=IN&ceid=IN%3Aen"],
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
    topics: ["general", "science"],
    feeds: {
      general: [
        "https://news.google.com/rss/search?q=site%3Aisro.gov.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      technology: [
        "https://news.google.com/rss/search?q=site%3Aisro.gov.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      science: [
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
    id: "esa-official",
    name: "ESA (official)",
    group: "Science & Space",
    site: "https://www.esa.int/",
    topics: ["science"],
    feeds: {
      science: ["https://news.google.com/rss/search?q=site%3Aesa.int&hl=en-IN&gl=IN&ceid=IN%3Aen"],
    },
  },
  {
    id: "spacecom",
    name: "Space.com",
    group: "Science & Space",
    site: "https://www.space.com/",
    topics: ["science"],
    feeds: {
      science: [
        "https://news.google.com/rss/search?q=site%3Aspace.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "sciencenews",
    name: "Science News",
    group: "Science & Space",
    site: "https://www.sciencenews.org/",
    topics: ["science"],
    feeds: {
      science: [
        "https://news.google.com/rss/search?q=site%3Asciencenews.org&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "nature",
    name: "Nature News",
    group: "Science & Space",
    site: "https://www.nature.com/",
    topics: ["science"],
    feeds: {
      science: [
        "https://news.google.com/rss/search?q=site%3Anature.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bbcsportfootball",
    name: "BBC Sport Football",
    group: "Football",
    site: "https://www.bbc.com/sport/football",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Abbc.com%2Fsport%2Ffootball&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "espnfc",
    name: "ESPN FC",
    group: "Football",
    site: "https://www.espn.com/soccer/",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Aespn.com%2Fsoccer&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "fifa-official",
    name: "FIFA (official)",
    group: "Football",
    site: "https://www.fifa.com/",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Afifa.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "uefa-official",
    name: "UEFA (official)",
    group: "Football",
    site: "https://www.uefa.com/",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Auefa.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "skysportsfootball",
    name: "Sky Sports Football",
    group: "Football",
    site: "https://www.skysports.com/football",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Askysports.com%2Ffootball&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "guardianfootball",
    name: "The Guardian Football",
    group: "Football",
    site: "https://www.theguardian.com/football",
    topics: ["football"],
    feeds: {
      football: [
        "https://news.google.com/rss/search?q=site%3Atheguardian.com%2Ffootball&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "espn",
    name: "ESPN",
    group: "Other Sports",
    site: "https://www.espn.com/",
    topics: ["otherSports"],
    feeds: {
      otherSports: [
        "https://news.google.com/rss/search?q=site%3Aespn.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "olympics-official",
    name: "Olympics.com (official)",
    group: "Other Sports",
    site: "https://www.olympics.com/",
    topics: ["otherSports"],
    feeds: {
      otherSports: [
        "https://news.google.com/rss/search?q=site%3Aolympics.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "formula1-official",
    name: "Formula 1 (official)",
    group: "Other Sports",
    site: "https://www.formula1.com/",
    topics: ["otherSports"],
    feeds: {
      otherSports: [
        "https://news.google.com/rss/search?q=site%3Aformula1.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bwf-official",
    name: "BWF (official)",
    group: "Other Sports",
    site: "https://bwfbadminton.com/",
    topics: ["otherSports"],
    feeds: {
      otherSports: [
        "https://news.google.com/rss/search?q=site%3Abwfbadminton.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bbc-politics",
    name: "BBC News Politics",
    group: "Politics",
    site: "https://www.bbc.com/news/politics",
    topics: ["politics"],
    feeds: {
      politics: [
        "https://news.google.com/rss/search?q=site%3Abbc.com%2Fnews%2Fpolitics&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "reuters-politics",
    name: "Reuters Politics",
    group: "Politics",
    site: "https://www.reuters.com/world/",
    topics: ["politics"],
    feeds: {
      politics: [
        "https://news.google.com/rss/search?q=site%3Areuters.com%2Fworld&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "ap-politics",
    name: "Associated Press Politics",
    group: "Politics",
    site: "https://apnews.com/hub/politics",
    topics: ["politics"],
    feeds: {
      politics: [
        "https://news.google.com/rss/search?q=site%3Aapnews.com%20politics&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "guardian-politics",
    name: "The Guardian Politics",
    group: "Politics",
    site: "https://www.theguardian.com/politics",
    topics: ["politics"],
    feeds: {
      politics: [
        "https://news.google.com/rss/search?q=site%3Atheguardian.com%2Fpolitics&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "cnn-politics",
    name: "CNN Politics",
    group: "Politics",
    site: "https://edition.cnn.com/politics",
    topics: ["politics"],
    feeds: {
      politics: [
        "https://news.google.com/rss/search?q=site%3Aedition.cnn.com%2Fpolitics&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "economic-times-markets",
    name: "Economic Times Markets",
    group: "Stock Market",
    site: "https://economictimes.indiatimes.com/markets",
    topics: ["stockMarket", "business"],
    feeds: {
      stockMarket: [
        "https://news.google.com/rss/search?q=site%3Aeconomictimes.indiatimes.com%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Aeconomictimes.indiatimes.com%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "moneycontrol-markets",
    name: "Moneycontrol Markets",
    group: "Stock Market",
    site: "https://www.moneycontrol.com/news/business/markets/",
    topics: ["stockMarket", "business"],
    feeds: {
      stockMarket: [
        "https://news.google.com/rss/search?q=site%3Amoneycontrol.com%2Fnews%2Fbusiness%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Amoneycontrol.com%2Fnews%2Fbusiness%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "business-standard-markets",
    name: "Business Standard Markets",
    group: "Stock Market",
    site: "https://www.business-standard.com/markets",
    topics: ["stockMarket", "business"],
    feeds: {
      stockMarket: [
        "https://news.google.com/rss/search?q=site%3Abusiness-standard.com%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Abusiness-standard.com%2Fmarkets&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "nse-announcements",
    name: "NSE announcements (official)",
    group: "Stock Market",
    site: "https://www.nseindia.com/",
    topics: ["stockMarket", "business"],
    feeds: {
      stockMarket: [
        "https://news.google.com/rss/search?q=site%3Anseindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Anseindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
    },
  },
  {
    id: "bse-announcements",
    name: "BSE announcements (official)",
    group: "Stock Market",
    site: "https://www.bseindia.com/",
    topics: ["stockMarket", "business"],
    feeds: {
      stockMarket: [
        "https://news.google.com/rss/search?q=site%3Abseindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      business: [
        "https://news.google.com/rss/search?q=site%3Abseindia.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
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
    topics: ["cricket", "hockey", "otherSports"],
    feeds: {
      cricket: [
        "https://news.google.com/rss/search?q=site%3Asportstar.thehindu.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      hockey: [
        "https://news.google.com/rss/search?q=site%3Asportstar.thehindu.com%2Fhockey&hl=en-IN&gl=IN&ceid=IN%3Aen",
      ],
      otherSports: [
        "https://news.google.com/rss/search?q=site%3Asportstar.thehindu.com%2Fsports&hl=en-IN&gl=IN&ceid=IN%3Aen",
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
  "Science & Space",
  "Tamil News",
  "Cricket & Sports",
  "Football",
  "Hockey",
  "Other Sports",
  "Business",
  "Cinema",
  "Health",
  "Politics",
  "Stock Market",
  "Education",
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
  science: "🔭 Space & Science",
  football: "⚽ Football",
  hockey: "🏑 Hockey",
  otherSports: "🏅 Other Sports",
  health: "🩺 Health",
  politics: "🏛️ Politics",
  stockMarket: "📈 Stock Market",
  education: "🎓 Education",
  tamil: "📰 Tamil News",
};

/** Keyword-based topic detection. */
export function detectTopic(text: string): Topic {
  const t = text.toLowerCase();
  const has = (words: string[]) => words.some((w) => t.includes(w));

  if (
    has([
      "bollywood",
      "kollywood",
      "tollywood",
      "hollywood",
      "box office",
      "ott",
      "film",
      "movie",
      "cinema",
      "premiere",
      "premiered",
      "trailer",
      "actor",
      "actress",
      "filmfare",
      "திரைப்படம்",
      "கோலிவுட்",
      "பாலிவுட்",
      "ஹாலிவுட்",
      "சினிமா",
      "பாக்ஸ் ஆபிஸ்",
      "படம்",
      "बॉलीवुड",
      "हॉलीवुड",
      "सिनेमा",
      "फिल्म",
      "बॉक्स ऑफिस",
    ])
  )
    return "cinema";

  if (
    has([
      "space",
      "astronomy",
      "astronomer",
      "isro",
      "nasa",
      "esa",
      "chandrayaan",
      "aditya-l1",
      "gaganyaan",
      "mangalyaan",
      "artemis",
      "apollo",
      "james webb",
      "hubble",
      "perseverance rover",
      "mars rover",
      "launch vehicle",
      "satellite launch",
      "space mission",
      "spacecraft",
      "இஸ்ரோ",
      "நாசா",
      "விண்வெளி",
      "சந்திரயான்",
      "ஆதித்யா-எல்1",
      "ககன்யான்",
      "इसरो",
      "नासा",
      "अंतरिक्ष",
      "चंद्रयान",
      "आदित्य-एल1",
      "गगनयान",
      "science",
      "scientific research",
      "research study",
      "scientist",
      "laboratory",
      "physics",
      "biology",
      "chemistry",
      "climate research",
      "ஆராய்ச்சி",
      "அறிவியல்",
      "विज्ञान",
      "अनुसंधान",
    ])
  )
    return "science";

  if (
    has([
      "football",
      "soccer",
      "fifa",
      "uefa",
      "premier league",
      "english premier league",
      "epl",
      "la liga",
      "isl",
      "indian super league",
      "champions league",
      "europa league",
      "world cup qualifier",
      "world cup final",
      "transfer window",
      "manchester city",
      "manchester united",
      "real madrid",
      "barcelona fc",
      "liverpool fc",
      "bayern munich",
      "paris saint-germain",
      "psg",
      "lionel messi",
      "cristiano ronaldo",
      "kylian mbappe",
      "erling haaland",
      "sunil chhetri",
      "கால்பந்து",
      "ஃபிஃபா",
      "மெஸ்ஸி",
      "கிறிஸ்டியானோ ரொனால்டோ",
      "फुटबॉल",
      "फ़ुटबॉल",
      "फीफा",
      "मेस्सी",
      "क्रिस्टियानो रोनाल्डो",
    ])
  )
    return "football";

  if (
    has([
      "hockey",
      "field hockey",
      "fih",
      "hockey india",
      "hockey india league",
      "hockey pro league",
      "fih pro league",
      "asian champions trophy",
      "harmanpreet singh",
      "manpreet singh",
      "pr sreejesh",
      "savita punia",
      "india men's hockey",
      "india women's hockey",
      "ஹாக்கி",
      "இந்திய ஹாக்கி",
      "ஹர்மன்ப்ரீத் சிங்",
      "हॉकी",
      "हरमनप्रीत सिंह",
      "सविता पुनिया",
    ])
  )
    return "hockey";

  if (
    has([
      "tennis",
      "badminton",
      "formula 1",
      "formula one",
      "f1",
      "kabaddi",
      "pro kabaddi",
      "olympics",
      "olympic games",
      "athletics",
      "world athletics",
      "bwf",
      "grand slam",
      "wimbledon",
      "french open",
      "us open",
      "australian open",
      "novak djokovic",
      "carlos alcaraz",
      "pv sindhu",
      "saina nehwal",
      "lakshya sen",
      "neeraj chopra",
      "max verstappen",
      "pardeep narwal",
      "பேட்மிண்டன்",
      "டென்னிஸ்",
      "ஒலிம்பிக்",
      "தடகளம்",
      "கபடி",
      "விஸ்வநாதன் ஆனந்த்",
      "बैडमिंटन",
      "टेनिस",
      "ओलंपिक",
      "एथलेटिक्स",
      "कबड्डी",
      "नीरज चोपड़ा",
      "पीवी सिंधु",
    ])
  )
    return "otherSports";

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

  if (
    has([
      "health",
      "healthcare",
      "public health",
      "disease",
      "outbreak",
      "epidemic",
      "pandemic",
      "vaccine",
      "vaccination",
      "clinical trial",
      "medical research",
      "hospital",
      "medicine",
      "நலவாழ்வு",
      "சுகாதாரம்",
      "மருத்துவம்",
      "நோய்",
      "தடுப்பூசி",
      "स्वास्थ्य",
      "चिकित्सा",
      "बीमारी",
      "टीका",
    ])
  )
    return "health";

  if (
    has([
      "artificial intelligence",
      "smartphone",
      "software",
      "technology",
      "tech industry",
      "semiconductor",
      "chipmaker",
      "startup",
      "google",
      "apple",
      "microsoft",
      "செயற்கை நுண்ணறிவு",
      "தொழில்நுட்பம்",
      "प्रौद्योगिकी",
      "तकनीक",
    ])
  )
    return "technology";

  if (/[\u0B80-\u0BFF]/.test(text)) return "tamil";
  if (has(["tamil nadu", "chennai", "madurai", "coimbatore", "stalin", "dmk", "aiadmk", "tamil"]))
    return "tamil";

  if (
    has([
      "politics",
      "political",
      "election",
      "elections",
      "parliament",
      "legislature",
      "president",
      "prime minister",
      "chief minister",
      "government",
      "minister",
      "political party",
      "campaign",
      "polling",
      "vote count",
      "modi government",
      "trump administration",
      "राजनीति",
      "चुनाव",
      "संसद",
      "मंत्री",
      "सरकार",
    ])
  )
    return "politics";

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

  if (has(["ai ", "app ", "chip", "tech"])) return "technology";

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
    science: ["nasa-official", "isro-official", "esa-official", "spacecom"],
    football: ["fifa-official", "uefa-official", "bbcsportfootball", "espnfc"],
    hockey: ["sportstar"],
    otherSports: ["olympics-official", "formula1-official", "bwf-official", "espn"],
    health: [],
    politics: ["bbc-politics", "reuters-politics", "ap-politics", "guardian-politics"],
    stockMarket: [
      "economic-times-markets",
      "moneycontrol-markets",
      "nse-announcements",
      "bse-announcements",
    ],
    education: [],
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
