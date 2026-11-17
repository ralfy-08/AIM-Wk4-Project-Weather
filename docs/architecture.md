# System Architecture — SawitRain AI

## 1. High-Level Overview
SawitRain AI is a Next.js 14 (App Router) web application designed for palm oil traders and analysts to evaluate regional rainfall anomalies across 9 major Malaysian and Indonesian plantation belts (sampled across 90 estate-belt coordinates) and generate AI-driven agronomic supply-risk assessments.

## 2. Hybrid Data Pipeline (Zero-DB, Low-Latency)
To avoid database pause risks, external DB credentials, and Open-Meteo rate-limit bottlenecks during live usage:
1. **Offline Seed Script (`scripts/seed-historical.ts`):**
   - Queries Open-Meteo Historical Archive (`/v1/archive`, ERA5-Land) from `2005-01-01` to 5 days prior to build date across 10 spatially distributed plantation coordinates per region (90 total coordinates).
   - Aggregates the 10 coordinates into a regional daily mean precipitation (`mm`), regional point-max (`mm`), and regional point-min (`mm`).
   - Outputs compact, pre-indexed JSON files in `data/regions/{regionId}.json` (~220 KB per region).
2. **Live Incremental & Forecast Layer (`src/app/api/rainfall/route.ts`):**
   - Reads the 2005–present historical baseline from `data/regions/{regionId}.json` in <5ms.
   - Fetches only the bridge gap (`past_days=14`) plus the forward outlook (`forecast_days=7`) from Open-Meteo Forecast API (`/v1/forecast`), cached via Next.js `fetch` revalidation (`revalidate: 10800` / 3 hours).
   - Merges historical actuals, recent actuals, and the 7-day forecast into a seamless timeline.
3. **Deterministic Anomaly Engine (`src/lib/anomalyEngine.ts`):**
   - Computes exact cumulative rainfall vs. the prior 5-year same-calendar-window average, 2005–present climatological average, % deviation, consecutive dry days (<1.0 mm), heavy flood-risk days (>=40.0 mm mean or >=65.0 mm point max), and optional El Niño analog year comparison (2006, 2009, 2015, 2019, 2023).
4. **Agentic Agronomic Risk Synthesizer (`src/app/api/analyze/route.ts`):**
   - Receives verified quantitative metrics from the anomaly engine.
   - Uses Vercel AI SDK + OpenRouter (`@openrouter/ai-sdk-provider`) with structured output (`generateObject` / Zod schema) to produce a grounded **Desk Risk Memo** separating immediate harvesting/OER logistics risk from lagged (6–9 month) FFB biological yield stress.

## 3. Data Flow Diagram
[User UI: Region, Date Range, Analog Year]
       │
       ▼
[Next.js API: /api/rainfall] ──► Reads local 2005–present JSON (10-pt spatial avg)
       │                     └──► Fetches Open-Meteo /v1/forecast (past 14d + next 7d, 3h cache)
       ▼
[Anomaly Engine (Deterministic)] ──► 5-Yr Avg, 2005–Present Avg, % Dev, Dry Streaks, Flood Days, 7d Outlook
       │
       ├──► [UI Charts & CSV Export]
       │
       ▼
[Next.js API: /api/analyze] ──► Vercel AI SDK + OpenRouter (Structured Agronomic Rules + Analog Context)
       │
       ▼
[UI Desk Risk Memo: Severity Score, Immediate Logistics Risk, 6-9M Yield Outlook, Watchpoints]