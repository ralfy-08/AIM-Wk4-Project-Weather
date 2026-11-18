'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { PALM_REGIONS } from '@/config/regions';
import type { AnomalySummary } from '@/lib/anomalyEngine';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import {
  CloudRain,
  AlertTriangle,
  Sparkles,
  Download,
  Calendar,
  Droplets,
  Flame,
  TrendingUp,
} from 'lucide-react';

interface DeskMemo {
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  anomalyClassification: string;
  immediateHarvestLogisticsImpact: string;
  laggedYieldImpact6To9Months: string;
  sevenDayForecastModifier: string;
  deskTakeaway: string;
}

const EL_NINO_ANALOGS = [
  { label: 'None (Baseline Only)', value: '' },
  { label: '2006 Moderate El Niño', value: '2006' },
  { label: '2009 El Niño Event', value: '2009' },
  { label: '2015 Super El Niño', value: '2015' },
  { label: '2019 Dry Spell / Haze', value: '2019' },
  { label: '2023 El Niño Cycle', value: '2023' },
];

function getDefaultDates(daysBack = 30) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - daysBack);
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

export default function SawitRainDashboard() {
  const defaults = getDefaultDates(30);
  const [regionId, setRegionId] = useState<string>('riau');
  const [startDate, setStartDate] = useState<string>(defaults.startDate);
  const [endDate, setEndDate] = useState<string>(defaults.endDate);
  const [analogYear, setAnalogYear] = useState<string>('2015');

  const [summary, setSummary] = useState<AnomalySummary | null>(null);
  const [memo, setMemo] = useState<DeskMemo | null>(null);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [loadingAI, setLoadingAI] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = useCallback(async () => {
    setLoadingData(true);
    setError(null);
    setMemo(null);

    try {
      const params = new URLSearchParams({
        regionId,
        startDate,
        endDate,
        ...(analogYear ? { analogYear } : {}),
      });

      const res = await fetch(`/api/rainfall?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch rainfall telemetry');
      }
      setSummary(data);
      setLoadingData(false);

      // Automatically trigger AI Agronomic Risk Assessment
      setLoadingAI(true);
      const aiRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        throw new Error(aiData.error || 'Failed to generate AI risk memo');
      }
      setMemo(aiData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
      setLoadingData(false);
    } finally {
      setLoadingAI(false);
    }
  }, [regionId, startDate, endDate, analogYear]);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  const applyPreset = (days: number) => {
    const next = getDefaultDates(days);
    setStartDate(next.startDate);
    setEndDate(next.endDate);
  };

  const exportCsv = () => {
    if (!summary) return;
    const headers = ['Date', 'Actual_or_Forecast_mm', '5Yr_Avg_mm', 'Analog_mm', 'Is_Forecast'];
    const rows = summary.dailySeries.map((d) => [
      d.date,
      d.actualMm,
      d.fiveYearAvgMm,
      d.analogMm ?? '',
      d.isForecast ? 'YES' : 'NO',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sawitrain_${summary.regionId}_${summary.startDate}_to_${summary.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const riskBadgeColor = (level?: DeskMemo['riskLevel']) => {
    switch (level) {
      case 'SEVERE':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'MODERATE':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm uppercase tracking-wider">
              <CloudRain className="w-4 h-4" />
              CPO Supply & Agronomic Weather Intelligence
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
              SawitRain AI — Plantation Rainfall & Yield Risk Monitor
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              10-point estate-belt spatial grid per region • 2005–present baseline • 7-day forward outlook
            </p>
          </div>
          <button
            onClick={exportCsv}
            disabled={!summary}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-sm font-medium border border-slate-700 transition"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </header>

        {/* Control Bar */}
        <section className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Palm Oil Region (10 Sample Points)
            </label>
            <select
              value={regionId}
              onChange={(e) => setRegionId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            >
              {PALM_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.country} — {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              min="2005-01-01"
              max={endDate}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              El Niño Analog Overlay
            </label>
            <select
              value={analogYear}
              onChange={(e) => setAnalogYear(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              {EL_NINO_ANALOGS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Presets */}
          <div className="md:col-span-5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400">Presets:</span>
              {[30, 60, 90, 180].map((d) => (
                <button
                  key={d}
                  onClick={() => applyPreset(d)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  Last {d}D
                </button>
              ))}
            </div>
            <button
              onClick={runAnalysis}
              disabled={loadingData || loadingAI}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-semibold text-white transition"
            >
              {loadingData ? 'Loading Telemetry...' : 'Refresh Analysis'}
            </button>
          </div>
        </section>

        {error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* KPI Strip */}
        {summary && (
          <section className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-400" /> Cumulative Rain
              </div>
              <div className="text-xl font-bold mt-1">{summary.cumulativeMm} mm</div>
              <div className="text-xs text-slate-500 mt-0.5">5-Yr Avg: {summary.fiveYearAvgMm} mm</div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">vs. 5-Yr Baseline</div>
              <div
                className={`text-xl font-bold mt-1 ${
                  summary.pctVsFiveYear < -20
                    ? 'text-amber-400'
                    : summary.pctVsFiveYear > 30
                    ? 'text-sky-400'
                    : 'text-emerald-400'
                }`}
              >
                {summary.pctVsFiveYear > 0 ? '+' : ''}
                {summary.pctVsFiveYear}%
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                vs 2005–Now: {summary.pctVsTwentyYear > 0 ? '+' : ''}
                {summary.pctVsTwentyYear}%
              </div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> Max Dry Streak
              </div>
              <div className="text-xl font-bold mt-1">{summary.maxConsecutiveDryDays} days</div>
              <div className="text-xs text-slate-500 mt-0.5">&lt; 1.0 mm/day</div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Drought Impact Days</div>
              <div className="text-xl font-bold mt-1 text-amber-300">
                {summary.droughtImpactDays} days
              </div>
              <div className="text-xs text-slate-500 mt-0.5">In &ge;14d dry spells</div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Flood Disruption Days</div>
              <div className="text-xl font-bold mt-1 text-sky-300">
                {summary.heavyRainDisruptionDays} days
              </div>
              <div className="text-xs text-slate-500 mt-0.5">&ge;40mm mean / &ge;65mm max</div>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Next 7D Forecast
              </div>
              <div className="text-xl font-bold mt-1">{summary.next7DaysForecastMm} mm</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Normal: {summary.next7DaysNormalMm} mm
              </div>
            </div>
          </section>
        )}

        {/* Main Content Grid: Chart + AI Agronomic Risk Memo */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart Panel */}
          <div className="lg:col-span-2 bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-white">
                  Daily Regional Mean Precipitation vs. 5-Year Baseline
                </h2>
                <p className="text-xs text-slate-400">
                  Solid bars: historical actuals • Amber bars: 7-day forecast • Green line: 5-yr daily normal
                </p>
              </div>
            </div>

            <div className="h-80 w-full">
              {summary ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={summary.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={24} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="mm" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="actualMm" name="Actual / 7D Forecast (mm)" radius={[2, 2, 0, 0]}>
                      {summary.dailySeries.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.isForecast ? '#f59e0b' : '#38bdf8'}
                        />
                      ))}
                    </Bar>
                    <Line
                      type="monotone"
                      dataKey="fiveYearAvgMm"
                      name="5-Yr Normal (mm)"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                    {analogYear && (
                      <Line
                        type="monotone"
                        dataKey="analogMm"
                        name={`${analogYear} Analog (mm)`}
                        stroke="#f43f5e"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                  Loading regional rainfall chart...
                </div>
              )}
            </div>
          </div>

          {/* AI Desk Risk Memo Card */}
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  AI Agronomic Desk Memo
                </div>
                {memo && (
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${riskBadgeColor(
                      memo.riskLevel
                    )}`}
                  >
                    {memo.riskLevel} RISK
                  </span>
                )}
              </div>

              {loadingAI ? (
                <div className="py-12 text-center text-sm text-slate-400 animate-pulse">
                  Synthesizing agronomic yield & logistics impact via OpenRouter...
                </div>
              ) : memo ? (
                <div className="space-y-4 mt-4 text-sm">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Regime Classification
                    </div>
                    <p className="text-white font-medium mt-0.5">{memo.anomalyClassification}</p>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Immediate Harvesting & OER Logistics
                    </div>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">
                      {memo.immediateHarvestLogisticsImpact}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      6–9 Month Lagged FFB Yield Outlook
                    </div>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">
                      {memo.laggedYieldImpact6To9Months}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Next 7-Day Forecast Modifier
                    </div>
                    <p className="text-slate-300 mt-0.5 leading-relaxed">
                      {memo.sevenDayForecastModifier}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-emerald-900/60">
                    <div className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                      Trading Desk Takeaway
                    </div>
                    <p className="text-slate-200 mt-1 text-xs leading-relaxed">
                      {memo.deskTakeaway}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  Select a region and date range to generate a supply risk memo.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}