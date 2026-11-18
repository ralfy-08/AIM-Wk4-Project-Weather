import { describe, it, expect } from 'vitest';
import { computeRainfallAnomaly, RainfallQuerySchema, DailyRegionalRecord } from '../anomalyEngine';

describe('SawitRain Anomaly Engine & Validation', () => {
  const mockRecords: DailyRegionalRecord[] = [
    ...[2020, 2021, 2022, 2023, 2024].flatMap((y) => [
      { date: `${y}-10-01`, meanMm: 10, maxMm: 15, minMm: 5 },
      { date: `${y}-10-02`, meanMm: 10, maxMm: 15, minMm: 5 },
    ]),
    { date: '2025-10-01', meanMm: 0.2, maxMm: 0.5, minMm: 0 },
    { date: '2025-10-02', meanMm: 0.0, maxMm: 0.0, minMm: 0 },
  ];

  it('1. Computes 5-year baseline, negative % anomaly, and consecutive dry days accurately', () => {
    const result = computeRainfallAnomaly({
      regionId: 'riau',
      regionName: 'Riau',
      country: 'Indonesia',
      startDate: '2025-10-01',
      endDate: '2025-10-02',
      allRecords: mockRecords,
      forecastRecords: [],
    });

    expect(result.cumulativeMm).toBe(0.2);
    expect(result.fiveYearAvgMm).toBe(20.0);
    expect(result.pctVsFiveYear).toBe(-99.0);
    expect(result.maxConsecutiveDryDays).toBe(2);
    expect(result.droughtImpactDays).toBe(0);
  });

  it('2. Counts droughtImpactDays when a dry streak reaches >= 14 consecutive days', () => {
    const fifteenDryDays: DailyRegionalRecord[] = Array.from({ length: 15 }, (_, i) => {
      const day = String(i + 1).padStart(2, '0');
      return { date: `2025-08-${day}`, meanMm: 0.1, maxMm: 0.3, minMm: 0 };
    });

    const result = computeRainfallAnomaly({
      regionId: 'peninsular-malaysia',
      regionName: 'Peninsular Malaysia (Johor, Pahang & Selangor)',
      country: 'Malaysia',
      startDate: '2025-08-01',
      endDate: '2025-08-15',
      allRecords: fifteenDryDays,
      forecastRecords: [],
    });

    expect(result.maxConsecutiveDryDays).toBe(15);
    expect(result.droughtImpactDays).toBe(15);
  });

  it('3. Flags heavy rainfall harvesting disruption days when mean >= 40mm or point max >= 65mm', () => {
    const floodRecords: DailyRegionalRecord[] = [
      { date: '2025-11-01', meanMm: 45.0, maxMm: 55.0, minMm: 30.0 },
      { date: '2025-11-02', meanMm: 22.0, maxMm: 70.0, minMm: 5.0 },
      { date: '2025-11-03', meanMm: 12.0, maxMm: 20.0, minMm: 4.0 },
    ];

    const result = computeRainfallAnomaly({
      regionId: 'sabah',
      regionName: 'Sabah',
      country: 'Malaysia',
      startDate: '2025-11-01',
      endDate: '2025-11-03',
      allRecords: floodRecords,
      forecastRecords: [],
    });

    expect(result.heavyRainDisruptionDays).toBe(2);
    expect(result.maxConsecutiveDryDays).toBe(0);
  });

  it('4. Rejects invalid region IDs, pre-2005 dates, and inverted date ranges via Zod schema', () => {
    expect(
      RainfallQuerySchema.safeParse({
        regionId: 'unknown-region',
        startDate: '2025-01-01',
        endDate: '2025-01-10',
      }).success
    ).toBe(false);

    expect(
      RainfallQuerySchema.safeParse({
        regionId: 'riau',
        startDate: '2004-12-31',
        endDate: '2025-01-10',
      }).success
    ).toBe(false);

    expect(
      RainfallQuerySchema.safeParse({
        regionId: 'riau',
        startDate: '2025-02-10',
        endDate: '2025-02-01',
      }).success
    ).toBe(false);
  });
});