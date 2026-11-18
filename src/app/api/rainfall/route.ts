import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PALM_REGIONS } from '@/config/regions';
import {
  computeRainfallAnomaly,
  DailyRegionalRecord,
  RainfallQuerySchema,
} from '@/lib/anomalyEngine';

interface StoredRegionFile {
  regionId: string;
  regionName: string;
  updatedAt: string;
  records: DailyRegionalRecord[];
}

interface OpenMeteoForecastPoint {
  daily: {
    time: string[];
    precipitation_sum: (number | null)[];
  };
}

async function fetchRecentAndForecast(
  points: { lat: number; lon: number }[]
): Promise<{ recentActuals: DailyRegionalRecord[]; forecastRecords: DailyRegionalRecord[] }> {
  const lats = points.map((p) => p.lat).join(',');
  const lons = points.map((p) => p.lon).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&past_days=14&forecast_days=7&daily=precipitation_sum&timezone=Asia%2FSingapore`;

  try {
    const res = await fetch(url, { next: { revalidate: 10800 } }); // 3-hour cache
    if (!res.ok) return { recentActuals: [], forecastRecords: [] };

    const raw = await res.json();
    const data: OpenMeteoForecastPoint[] = Array.isArray(raw) ? raw : [raw];
    const dates = data[0]?.daily?.time ?? [];
    const todayStr = new Date().toISOString().split('T')[0];

    const recentActuals: DailyRegionalRecord[] = [];
    const forecastRecords: DailyRegionalRecord[] = [];

    dates.forEach((date, idx) => {
      const vals = data
        .map((pt) => pt.daily.precipitation_sum[idx])
        .filter((v): v is number => v !== null && !Number.isNaN(v));

      const sum = vals.reduce((acc, v) => acc + v, 0);
      const record: DailyRegionalRecord = {
        date,
        meanMm: vals.length > 0 ? Number((sum / vals.length).toFixed(2)) : 0,
        maxMm: vals.length > 0 ? Number(Math.max(...vals).toFixed(2)) : 0,
        minMm: vals.length > 0 ? Number(Math.min(...vals).toFixed(2)) : 0,
      };

      if (date <= todayStr) {
        recentActuals.push(record);
      } else {
        forecastRecords.push(record);
      }
    });

    return { recentActuals, forecastRecords };
  } catch {
    return { recentActuals: [], forecastRecords: [] };
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = RainfallQuerySchema.safeParse({
    regionId: searchParams.get('regionId'),
    startDate: searchParams.get('startDate'),
    endDate: searchParams.get('endDate'),
    analogYear: searchParams.get('analogYear') || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { regionId, startDate, endDate, analogYear } = parsed.data;
  const region = PALM_REGIONS.find((r) => r.id === regionId)!;

  try {
    const filePath = path.join(process.cwd(), 'data', 'regions', `${regionId}.json`);
    const fileRaw = await fs.readFile(filePath, 'utf-8');
    const stored = JSON.parse(fileRaw) as StoredRegionFile;

    const { recentActuals, forecastRecords } = await fetchRecentAndForecast(region.points);

    // Merge pre-seeded 2005–present history with recent live actuals (recent overrides overlap)
    const mergedMap = new Map<string, DailyRegionalRecord>();
    for (const r of stored.records) mergedMap.set(r.date, r);
    for (const r of recentActuals) mergedMap.set(r.date, r);

    const allRecords = Array.from(mergedMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const summary = computeRainfallAnomaly({
      regionId: region.id,
      regionName: region.name,
      country: region.country,
      startDate,
      endDate,
      allRecords,
      forecastRecords,
      analogYear,
    });

    return NextResponse.json(summary);
  } catch (err) {
    console.error('Rainfall API error:', err);
    return NextResponse.json(
      { error: `Failed to load rainfall telemetry for ${region.name}` },
      { status: 500 }
    );
  }
}