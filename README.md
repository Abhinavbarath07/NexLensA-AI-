# NewsGuard AI

TRUTHCHECK AI

AI-Powered Fake News & Misinformation Detector

Build a complete, functional AI-powered Fake News / Misinformation Detection Web Application with an optional Chrome/Edge browser extension.

Tagline

"Verify before you trust."

The application must be simple, clean, easy to read, newspaper-themed, and useful for normal users.

---

1. MAIN PURPOSE

The user enters:

- News headline

- News claim

- News article text

- News URL

The system searches recent information from multiple established news sources and determines whether the claim is:

🟢 SUPPORTED

🔴 CONTRADICTED

🟡 MISLEADING

⚪ UNVERIFIED

Then show:

1. Verdict

2. Simple explanation

3. Evidence

4. What actually happened, when necessary

5. Related/latest news

6. Source links

7. Verification history

Do not overwhelm the user with technical information.

---

2. VERY IMPORTANT: LATEST 3–6 MONTHS

For every verification, the system must prioritize recent articles published within the previous 3–6 months.

The default search period should be:

Last 6 months

For example, if the current date is September 2026, search approximately:

March 2026 → September 2026

Also allow the system to prioritize the most recent 3 months when sufficient evidence is available.

Search priority:

0–3 months → highest priority

3–6 months → secondary priority

Older than 6 months → only use when necessary for background/context

Do NOT use old articles as if they are current evidence.

For historical events, older sources can be used when the claim itself refers to an older event, but clearly identify the article date.

---

3. NEWS SOURCES

Check recent articles from at least these sources where permitted access is available.

Indian General News

1. Times of India

2. India Today

3. Hindustan Times

4. The Hindu

5. Indian Express

6. NDTV

7. News18

8. CNN-News18

9. Deccan Herald

10. The Telegraph India

11. Business Standard

12. Financial Express

13. Tribune India

14. Deccan Chronicle

15. Firstpost

16. The Statesman

Tamil / Regional News

17. Dinamalar

18. Thanthi News / Thanthi TV

19. Dinamani

20. Maalaimalar

Cricket / Sports

21. Cricbuzz

22. ESPNcricinfo

Use official websites, official APIs, RSS feeds, licensed feeds, or other permitted access methods.

Do not violate website terms of service or robots.txt.

---

4. SMART SOURCE SELECTION

Identify the topic before searching.

For cricket-related claims:

Prioritize:

- Cricbuzz

- ESPNcricinfo

- Times of India

- India Today

- Hindustan Times

- The Hindu

- Indian Express

For Tamil Nadu/Tamil news:

Prioritize:

- Dinamalar

- Thanthi News

- Dinamani

- Maalaimalar

- The Hindu

For general Indian news:

Prioritize the relevant general-news sources.

For business:

Prioritize Business Standard, Financial Express and relevant business sections.

The system should still search multiple independent sources where possible.

---

5. DASHBOARD

Keep the dashboard extremely simple.

Header

📰 TruthCheck AI

Verify before you trust.

Navigation:

Home | History | Sources | Settings

Right side:

🌙 / ☀️ Theme toggle

---

6. NEWSPAPER-STYLE HERO

Use a clean newspaper-inspired visual.

Include permitted/generated images such as:

- Newspaper

- Person reading newspaper

- Digital newspaper

- Magnifying glass over newspaper

- News headlines

- Newspaper with verification symbol

Main heading:

Is this news true?

Subtitle:

Check a headline, article, claim or URL using recent reports from multiple news sources.

Large input:

«Paste a news headline, article, claim or URL here...»

Button:

🔍 CHECK NEWS

---

7. DO NOT SHOW COMPARISON ON DASHBOARD

IMPORTANT:

Do NOT show:

❌ Source comparison table

❌ Source-by-source comparison chart

❌ Source ranking

❌ Credibility ranking

❌ Confidence percentage

❌ Confidence graph

❌ AI score

❌ Complex analytics

The user should NOT have to compare 20 newspaper reports manually.

The backend should perform the comparison automatically.

The dashboard should show only the useful result.

---

8. VERIFICATION RESULT

After searching, display:

Verification Result

Claim

Show the user's claim.

Then show one clear result:

🟢 SUPPORTED

or

🔴 CONTRADICTED

or

🟡 MISLEADING

or

⚪ UNVERIFIED

---

9. SIMPLE EXPLANATION

Immediately below the verdict:

Why?

Give a short, easy-to-read explanation.

Example:

«Multiple recent reports from established news sources support the main details of this claim.»

Do not use complicated NLP terminology.

---

10. EVIDENCE SECTION

This is the most important section.

🔎 Evidence

Show the relevant evidence found from recent articles.

Each evidence card should contain:

Headline

Source

Published date

Short relevant excerpt/summary

Read Article

Example:

India wins the match

Cricbuzz · 18 Sept 2026

Short summary explaining the relevant evidence.

Read Article →

Only show evidence that is actually relevant to the user's claim.

---

11. EVIDENCE DATE REQUIREMENT

Every evidence article must display its publication date.

Prioritize:

Recent

0–3 months

Then:

Relevant

3–6 months

If an article is older than 6 months, clearly label it as:

Background information

Do not mix old background information with current evidence without explanation.

---

12. WHAT ACTUALLY HAPPENED

For:

🔴 CONTRADICTED

or

🟡 MISLEADING

show:

What Actually Happened?

Provide a simple factual explanation based on the recent evidence.

Example:

Claim:

«India won the match by 10 wickets.»

What recent reports indicate:

«The available reports indicate a different result.»

Then show the supporting evidence articles.

If the claim is already supported, this section can be omitted or replaced with:

Verified Information

---

13. RELATED NEWS

After Evidence, show:

📰 Related News

Display 5–10 relevant recent articles.

Prioritize articles from the last 3 months, followed by relevant articles from the last 6 months.

Each card:

- News image/thumbnail where permitted

- Headline

- Source

- Date

- Short summary

- Read Article button

Example:

Related News

📰 India announces new cricket squad

Cricbuzz · 12 Sept 2026

📰 India vs Australia match report

ESPNcricinfo · 10 Sept 2026

📰 Latest cricket updates

Times of India · 9 Sept 2026

---

14. NO FAKE RELATED ARTICLES

The system must NEVER invent:

- Headlines

- Images

- URLs

- Publication dates

- Summaries

- News sources

Every related-news card must come from an actual retrieved source.

If fewer than five relevant recent articles are available, simply display the available articles.

Do not create fake results to fill the UI.

---

15. HISTORY

Keep History as a separate button.

Store:

- Original claim

- Normalized claim

- Verdict

- Date/time checked

- Sources used

- Evidence

- Related articles

- Number of times checked

History should remain available after closing the application.

---

16. REPEATED NEWS

If the same or highly similar news is checked again:

Recognize it using a claim fingerprint and semantic similarity.

Example:

First:

«India defeated Australia by 10 wickets.»

Second:

«India beat Australia by ten wickets.»

Treat them as the same/similar claim.

Display:

Previously Checked

This or a similar claim was checked earlier.

🟢 Previous result: SUPPORTED

Checked: 20 Sept 2026

Buttons:

View Previous Result

🔄 Check Latest

---

17. IMPORTANT: ALWAYS ALLOW LATEST RECHECK

Because news can change, provide:

🔄 Check Latest

This must perform a fresh search of the latest available 3–6 months of sources rather than blindly returning an old result.

For breaking news, prioritize the newest available reports.

---

18. LIGHT / DARK MODE

Implement:

☀️ Light Mode

and

🌙 Dark Mode

Theme should:

- Change instantly

- Maintain readability

- Work across every page

- Remember the user's selection

Use a newspaper-inspired light theme and a clean dark newsroom-style theme.

---

19. SOURCES PAGE

Create a separate:

Trusted Sources

page.

Show all configured sources.

Group them:

Indian News

Times of India

India Today

Hindustan Times

The Hindu

Indian Express

NDTV

News18

etc.

Tamil News

Dinamalar

Thanthi News

Dinamani

Maalaimalar

Cricket

Cricbuzz

ESPNcricinfo

The Sources page should explain that the system uses these sources as evidence providers and does not assume every individual article is automatically correct.

---

20. HISTORY PAGE

History page should have:

Search History

Search previous checks...

Filters:

All | Supported | Contradicted | Misleading | Unverified

Each record:

📰 Claim

Verdict

Date

Times checked

Buttons:

View

Re-check

Delete

---

21. DUPLICATE HISTORY

If the same claim is checked multiple times:

Do not create unnecessary duplicate entries.

Instead show:

Times checked: 3

First checked: ...

Last checked: ...

Latest result: ...

Allow the user to open previous checks.

---

22. NLP

Use NLP for:

- Claim extraction

- Named Entity Recognition

- Keyword extraction

- Topic detection

- Date extraction

- Event extraction

- Semantic similarity

- Duplicate detection

The NLP system should help find relevant articles rather than independently inventing facts.

---

23. VERIFICATION LOGIC

Use this workflow:

Step 1

User submits claim/article/URL.

↓

Step 2

Extract the main claim.

↓

Step 3

Create normalized claim/fingerprint.

↓

Step 4

Check verification history.

↓

Step 5

Search recent sources.

↓

Step 6

Prioritize articles:

0–3 months

then

3–6 months

↓

Step 7

Compare evidence internally.

↓

Step 8

Determine:

SUPPORTED / CONTRADICTED / MISLEADING / UNVERIFIED

↓

Step 9

Generate a short explanation.

↓

Step 10

Display Evidence.

↓

Step 11

Display What Actually Happened, if needed.

↓

Step 12

Display Related News.

↓

Step 13

Save the verification in History.

---

24. UNVERIFIED RESULT

If reliable recent evidence cannot be found:

⚪ UNVERIFIED

Show:

«We could not find enough reliable recent evidence to verify this claim.»

Then show any relevant recent articles that were found.

Do NOT say:

«"This is fake."»

unless the available evidence actually contradicts the claim.

---

25. BROWSER EXTENSION

Create an optional Chrome/Edge extension.

When viewing a news article:

🔍 Check with TruthCheck AI

The extension sends the permitted article URL/text to the backend.

Show:

Verdict

Why?

Evidence

What Actually Happened

Related News

View Full Report

Do not alter or falsely label the original news website.

---

26. DASHBOARD FINAL DESIGN

The dashboard should contain only:

📰 TruthCheck AI

Verify before you trust.

↓

Newspaper Image / News Illustration

↓

Is this news true?

Paste headline, article, claim or URL

[ 🔍 CHECK NEWS ]

↓

Recent Checks

Small history cards.

↓

News Categories

📰 General

🇮🇳 India

🏏 Cricket

💼 Business

🌐 Technology

📰 Tamil News

↓

Latest News

Small newspaper-style news cards.

↓

Trusted Sources

Simple source logos/cards.

No comparison table.

No confidence percentage.

No complex graphs.

No source rankings.

---

27. DESIGN PRINCIPLE

The entire application should feel like:

📰 "A simple digital newspaper with an AI fact-checking assistant."

The user should understand the app immediately.

The most important result should be:

VERDICT → WHY → EVIDENCE → CORRECT INFORMATION → RELATED NEWS

---

28. FINAL TECH STACK

Frontend

React.js + CSS/Tailwind

Backend

Python + FastAPI

NLP

spaCy + Sentence Transformers + Hugging Face

Database

PostgreSQL or MongoDB

News retrieval

Official APIs / RSS / licensed feeds / permitted web access

Extension

Chrome Manifest V3

---

29. IMPORTANT IMPLEMENTATION RULES

1. Always prioritize recent 3–6 month sources.

1. Prioritize the newest 3 months when sufficient evidence exists.

1. Show article publication dates.

1. Never invent evidence.

1. Never invent news articles.

1. Never invent URLs.

1. Never treat lack of evidence as automatically false.

1. Do not display comparison tables on the dashboard.

1. Do not display confidence calculations on the dashboard.

1. Keep evidence easy to read.

1. Keep related news easy to read.

1. Detect repeated/similar claims.

1. Allow fresh re-checking.

1. Save verification history.

1. Support Light/Dark mode.

1. Use newspaper-style visuals.

1. Make the entire UI responsive.

1. Use permitted/official access methods for news sources.

---

FINAL USER EXPERIENCE

The complete experience should be:

Paste News

↓

Check News

↓

Search latest 3–6 months of relevant news

↓

AI analyzes the evidence

↓

🟢 SUPPORTED

🔴 CONTRADICTED

🟡 MISLEADING

⚪ UNVERIFIED

↓

Why?

↓

🔎 Evidence

↓

📰 What Actually Happened?

↓

📰 Related News

↓

📜 Save to History

The application should remain simple, fast, readable, and newspaper-like, with the complicated verification process happening in the backend rather than being exposed to the user.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
