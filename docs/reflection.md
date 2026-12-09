# Project Reflection — SawitRain AI

## 1. Problem Framing & Domain Value
As an agriculture commodity and equity trader, monitoring weather shocks across Malaysian and Indonesian palm oil (sawit) belts is critical because precipitation extremes drive supply risk on two distinct horizons: prolonged moisture deficits reduce fresh fruit bunch (FFB) yields 6–9 months later, while extreme rainfall disrupts immediate harvesting, estate logistics, and oil extraction rates (OER). Standard weather apps show city forecasts without multi-year agricultural baselines. SawitRain AI solves this by tracking 9 major palm oil regions (90 estate-belt coordinates) against 5-year and 20-year historical baselines, paired with an AI Agronomic Desk Memo generator.

## 2. Key Architecture & AI Design Trade-Offs
Two architectural choices kept the application fast, reliable, and verifiable:
- **Zero-Database Hybrid Data Pipeline:** Rather than risking free-tier external database inactivity pauses during grading, I pre-seeded 20+ years (2005–present) of daily ERA5-Land precipitation data into compact regional JSON files (`data/regions/*.json`) and combined them with live Open-Meteo 7-day forecasts. This eliminated database credentials and enabled sub-5ms historical baseline lookups.
- **Deterministic Math Before LLM Synthesis:** LLMs frequently hallucinate cumulative rainfall numbers. All quantitative metrics—cumulative precipitation, 5-year and 20-year anomalies, Consecutive Dry Days (`< 1.0 mm`), Drought Impact Days (`>= 14-day` streaks), Flood/Harvesting Disruption Days (`>= 40.0 mm` mean or `>= 65.0 mm` max point), and El Niño analog comparisons—are computed deterministically in `src/lib/anomalyEngine.ts` and verified with Vitest unit tests before OpenRouter (`deepseek/deepseek-v4.1-flash`) synthesizes the structured JSON risk memo.

- A lot of the system stack was co-designed with AI. As I do not have system development knowledge, I discussed with AI on the pros and cons of the different approaches to storing data for manipulation and display. 

## 3. Agentic Workflow & Production Lessons
Writing `docs/PRD.md`, `docs/architecture.md`, `spec.md`, `CLAUDE.md`, and `.cursorrules` before coding kept AI code generation aligned across Cursor and OpenCode—enforcing strict TypeScript, Zod input validation, and clean separation between pure math functions and React UI components.

Moving from local development to live production on Vercel highlighted three practical engineering lessons:
1. **Environment hygiene:** Ensuring `.gitignore` excluded `node_modules/` and `.next/` prevented bloated commits, while `.env.local` kept API keys out of Git history.
2. **Production environment parity:** Initially, the live Vercel app displayed an OpenRouter error banner until `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` were saved in Vercel's Project Settings and redeployed.
3. **Automated CI verification:** Configuring GitHub Actions (`.github/workflows/ci.yml`) to run `npm ci`, `npm test`, and `npm run build` on every push caught TypeScript and path issues before deployment.
4. **Automation by Agent** When the project requirements and brief is well set up, and the information or documentation of requirements is well entered into Github, the agents do a good job of developing it for you.
5. ** Get your API keys ready** Don't depend on the free tokens in the various apps, they run out quickly and then you get stuck half way.

## 4. What I Would Improve in v2
In v2, I plan to overlay historical Malaysian Palm Oil Board (MPOB) and GAPKI monthly FFB/CPO production series to backtest exact 6–9 month rainfall lag correlations and add side-by-side multi-region comparisons during active El Niño cycles. This will allow for quantitative modelling of palm fruit bunch yield impact by region due to weather related impacts.
