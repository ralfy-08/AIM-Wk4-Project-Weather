# SawitRain AI

**Live Deployment:** (https://aim-wk4-project-weather.vercel.app/)

SawitRain AI is an agentic rainfall-anomaly and supply-risk monitoring platform for the Malaysian and Indonesian palm oil (sawit) sector. It tracks precipitation anomalies and El Niño-style dry-spell risk across **9 major plantation regions** — 6 in Indonesia (Riau, North Sumatra, South Sumatra, Central Kalimantan, East Kalimantan, South Kalimantan) and 3 in Malaysia (Sabah, Sarawak, Peninsular Malaysia) — sampled at **90 estate-belt coordinates** (10 per region).

## 1. Problem Statement & Domain Context

Crude palm oil (CPO) traders and plantation analysts need to anticipate how weather shocks translate into supply risk:

- **El Niño / dry-spell exposure:** Prolonged rainfall deficits in Sumatra, Kalimantan, Sabah, Sarawak, and Peninsular Malaysia stress oil palm trees, reducing fresh fruit bunch (FFB) yields — with a **6–9 month lag** between the drought event and measurable production loss.
- **Immediate logistics risk:** Heavy-rain and flood days disrupt harvesting schedules, evacuation roads, and mill throughput (OER impact).
- **Fragmented data:** Turning raw gridded weather archives into a defensible desk view requires consistent regional aggregation, like-for-like historical baselines, and analog-year context (2006, 2009, 2015, 2019, 2023).

SawitRain AI closes this gap: it deterministically computes all rainfall statistics, then uses an LLM only to synthesize a grounded **Desk Risk Memo** — never to invent figures.

## 2. Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14 (App Router, TypeScript strict mode) |
| UI | Tailwind CSS, Recharts, Lucide Icons |
| AI Synthesis | Vercel AI SDK (`ai`) + `@openrouter/ai-sdk-provider` (structured output via Zod) |
| Validation | Zod |
| Testing | Vitest |
| Data Source | Open-Meteo ERA5-Land Historical Archive & Forecast API |
| Historical Storage | Local pre-indexed JSON (`data/regions/{regionId}.json`, no database) |
| CI/CD | GitHub Actions + Vercel |

## 3. System Architecture Summary

1. **Offline seed (`scripts/seed-historical.ts`)** — Build-time only. Queries the Open-Meteo historical archive (2005-01-01 through ~5 days prior) for 10 spatially distributed coordinates per region, aggregates regional daily means / point-max / point-min, and writes compact JSON baselines to `data/regions/`.
2. **`GET /api/rainfall`** — Reads the 2005–present local baseline (<5 ms), fetches only the bridge gap (`past_days=14`) and 7-day forecast from Open-Meteo (cached 3 h), and merges everything into a seamless timeline. Inputs (`regionId`, `startDate >= 2005-01-01`, `endDate >= startDate`, optional `analogYear`) are Zod-validated; invalid inputs return `400`.
3. **Deterministic anomaly engine (`src/lib/anomalyEngine.ts`)** — Computes cumulative rainfall vs. prior 5-year same-window baseline, 2005–present climatology, % deviation, consecutive dry days (<1.0 mm), drought impact days (≥14-day dry streaks), flood/harvest disruption days (≥40 mm regional mean or ≥65 mm point max), and optional El Niño analog-year comparison.
4. **`POST /api/analyze`** — Sends the verified `AnomalySummary` to OpenRouter via the Vercel AI SDK with `generateObject` + Zod, producing a structured `DeskMemo` (`riskLevel`, `anomalyClassification`, immediate harvest/logistics impact, lagged 6–9 month yield impact, 7-day forecast modifier, desk takeaway).

## 4. Local Development & Testing

### Prerequisites

- Node.js 20+
- An [OpenRouter](https://openrouter.ai) API key

### Setup

```bash
npm install
```

Create `.env.local` in the project root:

```bash
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=openai/gpt-4o-mini
```

> `OPENROUTER_MODEL` is optional and defaults to `openai/gpt-4o-mini`. Never commit `.env.local` — it is git-ignored.

### Run tests

```bash
npm test
```

### Start the dev server

```bash
npm run dev
```

Then open http://localhost:3000, pick a region, date range, and optional El Niño analog year, and run the analysis.

### Re-seeding historical data (optional)

```bash
npx tsx scripts/seed-historical.ts
```

Regenerates `data/regions/*.json` from the Open-Meteo archive.

## 5. Continuous Integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request to `main`: `npm ci` → `npm test` → `npm run build` on Node.js 20.

## 6. API Reference

### `GET /api/rainfall`

| Query param | Required | Description |
| --- | --- | --- |
| `regionId` | Yes | Region id, e.g. `riau`, `sabah` |
| `startDate` | Yes | `YYYY-MM-DD`, on/after `2005-01-01` |
| `endDate` | Yes | `YYYY-MM-DD`, on/after `startDate` |
| `analogYear` | No | `2005`–`2025` El Niño analog year |

### `POST /api/analyze`

Accepts a verified `AnomalySummary` JSON body and returns a structured `DeskMemo`.

## 7. Documentation & Artifacts
- [Product Requirements Document (PRD)](./docs/PRD.md)
- [System Architecture](./docs/architecture.md)
- [Technical Specification](./spec.md)
- [Project Reflection](./docs/reflection.md)


