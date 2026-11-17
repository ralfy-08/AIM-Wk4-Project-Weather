# Technical Specification — SawitRain AI

## 1. Target Regions (9 Regions × 10 Sample Points = 90 Coordinates)
Defined in `src/config/regions.ts`:
- **Indonesia (6):** `riau`, `north-sumatra`, `south-sumatra`, `central-kalimantan`, `east-kalimantan`, `south-kalimantan`
- **Malaysia (3):** `sabah`, `sarawak`, `peninsular-malaysia` (Johor, Pahang & Selangor)

## 2. Core Calculations (`src/lib/anomalyEngine.ts`)
- **Period Cumulative Rainfall:** Sum of daily regional mean precipitation (mm) across `[startDate, endDate]`.
- **5-Year Baseline:** Mean cumulative rainfall over the exact same `MM-DD` window across the preceding 5 calendar years (`Feb 29` mapped to `Feb 28`).
- **2005–Present Climatology:** Mean cumulative rainfall over the same `MM-DD` window from `2005` through `startYear - 1`.
- **Consecutive Dry Days (CDD):** Max contiguous streak of days where regional mean rainfall `< 1.0 mm`.
- **Drought Impact Days:** Total days within `[startDate, endDate]` belonging to a contiguous dry streak of `>= 14` consecutive days with regional mean rainfall `< 1.0 mm`.
- **Flood / Harvesting Disruption Days:** Days where regional mean rainfall `>= 40.0 mm` OR single-point max `>= 65.0 mm`.
- **7-Day Forward Outlook:** Sum of forecast precipitation over `[today + 1, today + 7]` vs. historical 5-year normal.

## 3. API Contracts & Input Validation (Zod)
- **`GET /api/rainfall`:** Validates `regionId`, `startDate >= 2005-01-01`, `endDate >= startDate`, and optional `analogYear` (`2005..2025`). Returns `400` on invalid input.
- **`POST /api/analyze`:** Accepts verified `AnomalySummary` JSON and returns structured `DeskMemoSchema` (`riskLevel`, `anomalyClassification`, `immediateHarvestLogisticsImpact`, `laggedYieldImpact6To9Months`, `sevenDayForecastModifier`, `deskTakeaway`) via OpenRouter.