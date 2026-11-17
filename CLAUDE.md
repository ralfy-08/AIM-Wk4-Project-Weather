# CLAUDE.md — Project Instructions for AI Assistants

## Tech Stack
- Next.js 14 (App Router, TypeScript strict mode), Tailwind CSS, Recharts, Lucide Icons
- AI SDK: `ai` + `@openrouter/ai-sdk-provider` using `process.env.OPENROUTER_API_KEY`
- Validation: `zod` | Testing: `vitest`

## Guardrails
1. Never invent weather figures in LLM prompts; compute all stats deterministically in `src/lib/anomalyEngine.ts`.
2. Never hardcode secrets or expose `OPENROUTER_API_KEY` to client-side code.
3. Historical data (2005–present) is read from local `data/regions/{regionId}.json` seeded by `scripts/seed-historical.ts`.