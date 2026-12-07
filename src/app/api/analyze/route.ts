import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { generateObject, JSONParseError, NoObjectGeneratedError } from 'ai';

export const maxDuration = 30;

const GENERATE_ATTEMPTS = 2;
const RETRY_DELAY_MS = 1500;

const DailySeriesPointSchema = z.object({
  date: z.string(),
  actualMm: z.number(),
  fiveYearAvgMm: z.number(),
  analogMm: z.number().optional(),
  isForecast: z.boolean().optional(),
});

const AnomalySummarySchema = z.object({
  regionId: z.string().min(1),
  regionName: z.string().min(1),
  country: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  dayCount: z.number().int().nonnegative(),
  cumulativeMm: z.number(),
  fiveYearAvgMm: z.number(),
  twentyYearAvgMm: z.number(),
  pctVsFiveYear: z.number(),
  pctVsTwentyYear: z.number(),
  maxConsecutiveDryDays: z.number().int().nonnegative(),
  droughtImpactDays: z.number().int().nonnegative(),
  heavyRainDisruptionDays: z.number().int().nonnegative(),
  next7DaysForecastMm: z.number(),
  next7DaysNormalMm: z.number(),
  analogYear: z.number().int().optional(),
  analogCumulativeMm: z.number().optional(),
  dailySeries: z.array(DailySeriesPointSchema),
});

const DeskMemoSchema = z.object({
  riskLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'SEVERE']),
  anomalyClassification: z.string(),
  immediateHarvestLogisticsImpact: z.string(),
  laggedYieldImpact6To9Months: z.string(),
  sevenDayForecastModifier: z.string(),
  deskTakeaway: z.string(),
});

const SYSTEM_PROMPT = `You are a senior agronomic risk analyst for a crude palm oil (CPO) trading desk covering Malaysian and Indonesian oil palm belts.

You will receive verified, deterministically computed rainfall anomaly metrics for one region and date range. Never invent, alter, or extrapolate weather figures; ground every statement only in the supplied numbers.

Agronomic rulebook:
- Moisture deficit (< -25% vs. 5-year normal, or runs of >= 14 consecutive dry days below 1.0 mm/day) causes inflorescence abortion and depresses FFB yields roughly 6-9 months later.
- Heavy rainfall days (regional mean >= 40 mm or single-point max >= 65 mm) disrupt immediate harvesting, estate road access and lower OER.
- The 7-day forward outlook versus the 5-year normal should be framed as a near-term modifier, not a structural trend.

Return a structured desk memo that separates:
1. anomalyClassification - succinct regime label (e.g. "Severe Moisture Deficit", "Monsoon Surplus").
2. immediateHarvestLogisticsImpact - near-term harvesting, logistics and OER consequences.
3. laggedYieldImpact6To9Months - biological FFB yield implications 6-9 months forward.
4. sevenDayForecastModifier - how the next 7 days reinforce or offset the signal.
5. deskTakeaway - a single trading-desk action statement.
6. riskLevel - LOW, MODERATE, HIGH or SEVERE.

Keep each text field to 1-3 tight sentences suitable for a trading desk.`;

function isTransientGenerateError(err: unknown): boolean {
  if (NoObjectGeneratedError.isInstance(err) || JSONParseError.isInstance(err)) return true;
  if (err instanceof Error && err.name === 'AI_NoObjectGeneratedError') return true;

  const message = err instanceof Error ? err.message : String(err);
  return /could not parse|failed to parse|no object generated|unexpected token|invalid json|not valid json/i.test(
    message
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON' }, { status: 400 });
  }

  const parsed = AnomalySummarySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid AnomalySummary payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'OPENROUTER_API_KEY is not configured on the server' },
      { status: 503 }
    );
  }

  const summary = parsed.data;
  const metrics = {
    regionId: summary.regionId,
    regionName: summary.regionName,
    country: summary.country,
    startDate: summary.startDate,
    endDate: summary.endDate,
    dayCount: summary.dayCount,
    cumulativeMm: summary.cumulativeMm,
    fiveYearAvgMm: summary.fiveYearAvgMm,
    twentyYearAvgMm: summary.twentyYearAvgMm,
    pctVsFiveYear: summary.pctVsFiveYear,
    pctVsTwentyYear: summary.pctVsTwentyYear,
    maxConsecutiveDryDays: summary.maxConsecutiveDryDays,
    droughtImpactDays: summary.droughtImpactDays,
    heavyRainDisruptionDays: summary.heavyRainDisruptionDays,
    next7DaysForecastMm: summary.next7DaysForecastMm,
    next7DaysNormalMm: summary.next7DaysNormalMm,
    ...(summary.analogYear !== undefined ? { analogYear: summary.analogYear } : {}),
    ...(summary.analogCumulativeMm !== undefined
      ? { analogCumulativeMm: summary.analogCumulativeMm }
      : {}),
  };

  const openrouter = createOpenRouter({
    apiKey,
    appName: 'SawitRain AI',
    appUrl: 'https://sawitrain-ai.vercel.app',
  });

  try {
    let object: z.infer<typeof DeskMemoSchema> | undefined;

    for (let attempt = 1; attempt <= GENERATE_ATTEMPTS; attempt += 1) {
      try {
        const result = await generateObject({
          model: openrouter.chat(process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini'),
          schema: DeskMemoSchema,
          schemaName: 'DeskMemo',
          schemaDescription:
            'Structured agronomic supply-risk desk memo grounded in verified rainfall metrics.',
          system: SYSTEM_PROMPT,
          prompt: `Verified rainfall anomaly metrics:\n${JSON.stringify(metrics, null, 2)}`,
          temperature: 0.2,
          maxOutputTokens: 1500,
        });
        object = result.object;
        break;
      } catch (err) {
        const canRetry = attempt < GENERATE_ATTEMPTS && isTransientGenerateError(err);
        if (!canRetry) throw err;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }

    if (!object) {
      throw new Error('OpenRouter returned no desk memo');
    }

    return NextResponse.json(object);
  } catch (err) {
    console.error('Analyze API error:', err);
    return NextResponse.json(
      { error: 'Failed to generate agronomic desk memo via OpenRouter' },
      { status: 502 }
    );
  }
}
