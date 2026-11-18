import { z } from 'zod';
import { PALM_REGIONS } from '@/config/regions';

export interface DailyRegionalRecord {
  date: string; // YYYY-MM-DD
  meanMm: number;
  maxMm: number;
  minMm: number;
}

export const RainfallQuerySchema = z
  .object({
    regionId: z.string().refine((id) => PALM_REGIONS.some((r) => r.id === id), {
      message: 'Invalid palm oil region ID',
    }),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
    analogYear: z.coerce.number().int().min(2005).max(2025).optional(),
  })
  .refine((d) => d.startDate >= '2005-01-01', {
    message: 'startDate cannot be earlier than 2005-01-01',
    path: ['startDate'],
  })
  .refine((d) => d.startDate <= d.endDate, {
    message: 'startDate must be on or before endDate',
    path: ['endDate'],
  });

export interface AnomalySummary {
  regionId: string;
  regionName: string;
  country: string;
  startDate: string;
  endDate: string;
  dayCount: number;
  cumulativeMm: number;
  fiveYearAvgMm: number;
  twentyYearAvgMm: number;
  pctVsFiveYear: number;
  pctVsTwentyYear: number;
  maxConsecutiveDryDays: number; // < 1.0 mm
  droughtImpactDays: number; // days in >= 14-day dry streak (< 1.0 mm)
  heavyRainDisruptionDays: number; // regional mean >= 40 mm OR max point >= 65 mm
  next7DaysForecastMm: number;
  next7DaysNormalMm: number;
  analogYear?: number;
  analogCumulativeMm?: number;
  dailySeries: {
    date: string;
    actualMm: number;
    fiveYearAvgMm: number;
    analogMm?: number;
    isForecast?: boolean;
  }[];
}

function toMonthDay(dateStr: string): string {
  const md = dateStr.slice(5);
  return md === '02-29' ? '02-28' : md;
}

function getWindowDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  while (cur <= end && dates.length <= 366) {
    dates.push(cur.toISOString().split('T')[0]);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export function computeRainfallAnomaly(params: {
  regionId: string;
  regionName: string;
  country: string;
  startDate: string;
  endDate: string;
  allRecords: DailyRegionalRecord[];
  forecastRecords: DailyRegionalRecord[];
  analogYear?: number;
}): AnomalySummary {
  const { regionId, regionName, country, startDate, endDate, allRecords, forecastRecords, analogYear } = params;

  const byDate = new Map<string, DailyRegionalRecord>();
  for (const r of allRecords) byDate.set(r.date, r);

  const byMonthDayYear = new Map<string, Map<number, number>>();
  for (const r of allRecords) {
    const year = Number(r.date.slice(0, 4));
    const md = toMonthDay(r.date);
    if (!byMonthDayYear.has(md)) byMonthDayYear.set(md, new Map());
    byMonthDayYear.get(md)!.set(year, r.meanMm);
  }

  const windowDates = getWindowDates(startDate, endDate);
  const startYear = Number(startDate.slice(0, 4));

  let cumulativeMm = 0;
  let fiveYearAvgMm = 0;
  let twentyYearAvgMm = 0;
  let analogCumulativeMm = 0;

  let curDryStreak = 0;
  let maxConsecutiveDryDays = 0;
  let droughtImpactDays = 0;
  let heavyRainDisruptionDays = 0;

  const dailySeries: AnomalySummary['dailySeries'] = [];

  for (const date of windowDates) {
    const rec = byDate.get(date);
    const actual = rec ? rec.meanMm : 0;
    cumulativeMm += actual;

    if (actual < 1.0) {
      curDryStreak += 1;
      if (curDryStreak > maxConsecutiveDryDays) maxConsecutiveDryDays = curDryStreak;
      if (curDryStreak === 14) {
        droughtImpactDays += 14;
      } else if (curDryStreak > 14) {
        droughtImpactDays += 1;
      }
    } else {
      curDryStreak = 0;
    }

    if (rec && (rec.meanMm >= 40.0 || rec.maxMm >= 65.0)) {
      heavyRainDisruptionDays += 1;
    }

    const md = toMonthDay(date);
    const yearMap = byMonthDayYear.get(md);

    let sum5 = 0;
    let count5 = 0;
    for (let y = startYear - 5; y < startYear; y++) {
      const val = yearMap?.get(y);
      if (val !== undefined) {
        sum5 += val;
        count5 += 1;
      }
    }
    const day5YrAvg = count5 > 0 ? sum5 / count5 : actual;
    fiveYearAvgMm += day5YrAvg;

    let sumAll = 0;
    let countAll = 0;
    if (yearMap) {
      for (const [y, val] of yearMap.entries()) {
        if (y < startYear) {
          sumAll += val;
          countAll += 1;
        }
      }
    }
    const day20YrAvg = countAll > 0 ? sumAll / countAll : actual;
    twentyYearAvgMm += day20YrAvg;

    let analogMm: number | undefined;
    if (analogYear) {
      analogMm = yearMap?.get(analogYear) ?? 0;
      analogCumulativeMm += analogMm;
    }

    dailySeries.push({
      date,
      actualMm: Number(actual.toFixed(1)),
      fiveYearAvgMm: Number(day5YrAvg.toFixed(1)),
      ...(analogYear ? { analogMm: Number((analogMm ?? 0).toFixed(1)) } : {}),
    });
  }

  let next7DaysForecastMm = 0;
  let next7DaysNormalMm = 0;
  for (const f of forecastRecords.slice(0, 7)) {
    next7DaysForecastMm += f.meanMm;
    const md = toMonthDay(f.date);
    const fYear = Number(f.date.slice(0, 4));
    const yearMap = byMonthDayYear.get(md);
    let s5 = 0;
    let c5 = 0;
    for (let y = fYear - 5; y < fYear; y++) {
      const v = yearMap?.get(y);
      if (v !== undefined) {
        s5 += v;
        c5 += 1;
      }
    }
    const norm = c5 > 0 ? s5 / c5 : f.meanMm;
    next7DaysNormalMm += norm;

    dailySeries.push({
      date: f.date,
      actualMm: Number(f.meanMm.toFixed(1)),
      fiveYearAvgMm: Number(norm.toFixed(1)),
      isForecast: true,
    });
  }

  const pctVsFiveYear = fiveYearAvgMm > 0 ? ((cumulativeMm - fiveYearAvgMm) / fiveYearAvgMm) * 100 : 0;
  const pctVsTwentyYear = twentyYearAvgMm > 0 ? ((cumulativeMm - twentyYearAvgMm) / twentyYearAvgMm) * 100 : 0;

  return {
    regionId,
    regionName,
    country,
    startDate,
    endDate,
    dayCount: windowDates.length,
    cumulativeMm: Number(cumulativeMm.toFixed(1)),
    fiveYearAvgMm: Number(fiveYearAvgMm.toFixed(1)),
    twentyYearAvgMm: Number(twentyYearAvgMm.toFixed(1)),
    pctVsFiveYear: Number(pctVsFiveYear.toFixed(1)),
    pctVsTwentyYear: Number(pctVsTwentyYear.toFixed(1)),
    maxConsecutiveDryDays,
    droughtImpactDays,
    heavyRainDisruptionDays,
    next7DaysForecastMm: Number(next7DaysForecastMm.toFixed(1)),
    next7DaysNormalMm: Number(next7DaysNormalMm.toFixed(1)),
    ...(analogYear ? { analogYear, analogCumulativeMm: Number(analogCumulativeMm.toFixed(1)) } : {}),
    dailySeries,
  };
}
