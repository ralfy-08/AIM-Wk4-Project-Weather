import fs from 'node:fs/promises';
import path from 'node:path';
import { PALM_REGIONS, type PalmRegion } from '../src/config/regions';

const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const START_DATE = '2005-01-01';
const OUTPUT_DIR = path.join(process.cwd(), 'data', 'regions');
const REQUEST_DELAY_MS = 10000;
const MAX_RETRIES = 8;

interface OpenMeteoArchiveResponse {
  daily: {
    time: string[];
    precipitation_sum: (number | null)[];
  };
}

interface SeededRecord {
  date: string;
  meanMm: number;
  maxMm: number;
  minMm: number;
}

interface SeededRegionFile {
  regionId: string;
  regionName: string;
  updatedAt: string;
  records: SeededRecord[];
}

function getArchiveEndDate(): string {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 5);
  return end.toISOString().split('T')[0];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

async function fetchArchive(region: PalmRegion, endDate: string): Promise<OpenMeteoArchiveResponse[]> {
  const lats = region.points.map((p) => p.lat).join(',');
  const lons = region.points.map((p) => p.lon).join(',');
  const url =
    `${ARCHIVE_URL}?latitude=${lats}&longitude=${lons}` +
    `&start_date=${START_DATE}&end_date=${endDate}` +
    `&daily=precipitation_sum&timezone=Asia%2FSingapore`;

  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    let res: Response;
    try {
      res = await fetch(url);
    } catch (err) {
      lastError = err;
      console.warn(`  attempt ${attempt}/${MAX_RETRIES} failed: ${(err as Error).message}`);
      await sleep(REQUEST_DELAY_MS * attempt);
      continue;
    }

    if (res.status === 429) {
      lastError = new Error('Open-Meteo responded 429 Too Many Requests');
      const retryAfterSeconds = Number(res.headers.get('retry-after') ?? 0);
      const backoffMs = REQUEST_DELAY_MS * Math.min(2 ** (attempt - 1), 18);
      const waitMs = Math.max(retryAfterSeconds > 0 ? retryAfterSeconds * 1000 : 0, backoffMs);
      console.warn(
        `  rate limited (429), waiting ${Math.round(waitMs / 1000)}s before retry ${attempt}/${MAX_RETRIES}`
      );
      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      lastError = new Error(`Open-Meteo responded ${res.status} ${res.statusText}`);
      console.warn(`  attempt ${attempt}/${MAX_RETRIES} failed: ${(lastError as Error).message}`);
      await sleep(REQUEST_DELAY_MS * attempt);
      continue;
    }

    const raw = (await res.json()) as OpenMeteoArchiveResponse[] | OpenMeteoArchiveResponse;
    return Array.isArray(raw) ? raw : [raw];
  }
  throw lastError;
}

async function alreadySeeded(regionId: string): Promise<boolean> {
  try {
    const filePath = path.join(OUTPUT_DIR, `${regionId}.json`);
    const parsed = JSON.parse(await fs.readFile(filePath, 'utf-8')) as SeededRegionFile;
    return Array.isArray(parsed.records) && parsed.records.length > 0;
  } catch {
    return false;
  }
}

function aggregateRegion(region: PalmRegion, responses: OpenMeteoArchiveResponse[]): SeededRecord[] {
  const dates = responses[0]?.daily?.time ?? [];
  return dates.map((date, idx) => {
    const values = responses
      .map((pt) => pt.daily.precipitation_sum[idx])
      .filter((v): v is number => v !== null && !Number.isNaN(v));

    if (values.length === 0) {
      return { date, meanMm: 0, maxMm: 0, minMm: 0 };
    }

    const sum = values.reduce((acc, v) => acc + v, 0);
    return {
      date,
      meanMm: round2(sum / values.length),
      maxMm: round2(Math.max(...values)),
      minMm: round2(Math.min(...values)),
    };
  });
}

async function seedRegion(region: PalmRegion, endDate: string): Promise<void> {
  console.log(`[seed] ${region.id} (${region.name}) ...`);
  const responses = await fetchArchive(region, endDate);
  if (responses.length !== region.points.length) {
    throw new Error(
      `Expected ${region.points.length} coordinate responses for ${region.id}, received ${responses.length}`
    );
  }

  const payload: SeededRegionFile = {
    regionId: region.id,
    regionName: region.name,
    updatedAt: new Date().toISOString(),
    records: aggregateRegion(region, responses),
  };

  const filePath = path.join(OUTPUT_DIR, `${region.id}.json`);
  await fs.writeFile(filePath, JSON.stringify(payload), 'utf-8');
  const sizeKb = Math.round(Buffer.byteLength(JSON.stringify(payload)) / 1024);
  console.log(
    `[seed] ${region.id}: ${payload.records.length} days (${payload.records[0]?.date} -> ${
      payload.records[payload.records.length - 1]?.date
    }) ~${sizeKb} KB`
  );
}

async function main(): Promise<void> {
  const endDate = getArchiveEndDate();
  console.log(`Seeding Open-Meteo ERA5-Land archive ${START_DATE} -> ${endDate} for ${PALM_REGIONS.length} regions`);

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  for (const region of PALM_REGIONS) {
    if (await alreadySeeded(region.id)) {
      console.log(`[seed] ${region.id}: already seeded, skipping`);
      continue;
    }
    await seedRegion(region, endDate);
    await sleep(REQUEST_DELAY_MS);
  }

  console.log(`Done. Files written to ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exitCode = 1;
});
