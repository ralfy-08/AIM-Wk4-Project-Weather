# Phase 1: Validation & Product Requirements Document (PRD) — SawitRain AI

## 1. Seven-Step Idea Validation
1. **Problem Identification:** Crude Palm Oil (CPO) traders and veg-oil analysts need to monitor rainfall anomalies across key Malaysian and Indonesian plantation belts to anticipate Fresh Fruit Bunch (FFB) yield stress and harvesting/logistics disruptions.
2. **Target User Definition:** Physical and futures CPO traders, vegetable oil desk analysts, and plantation supply-chain risk managers.
3. **Hypothesis Formulation:** If a trader can select any custom date range and palm-growing sub-region, automatically compare cumulative rainfall (averaged across 10 sample points per region) against a 5-year and 22-year (2005–present) historical baseline plus a 7-day forecast, and have an AI agent synthesize the agronomic implications, then they will identify supply-side risks faster and more consistently than manually pulling raw weather tables.
4. **Current Workflow & Pain Audit:** Analysts either pay high fees for institutional ag-weather terminals or manually download CSVs across disparate weather sites, calculate multi-year baselines in spreadsheets, and separately assess agronomic impact.
5. **MVP Scope Definition:** A focused web app covering 9 major palm-growing regions in Indonesia & Malaysia (10 estate-belt coordinates per region = 90 total sample points), custom date-range anomaly calculations (2005–present + 7-day forecast), El Niño analog year overlays, and an OpenRouter-powered AI Agronomic Desk Risk Memo generator.
6. **Technical Feasibility Check:** Historical daily precipitation from 2005-01-01 is pre-seeded from Open-Meteo Historical Archive into local repository JSON files (~2 MB total) for zero-latency reads, bridged with live recent actuals and a 7-day forward forecast from Open-Meteo Forecast API.
7. **Success Criteria:** A user selects a region and date range, views accurate 5-year and 2005–present baseline comparisons, and generates a structured, domain-accurate supply-risk memo in under 10 seconds with zero manual spreadsheet work.

## 2. User, Problem & Market Evidence
- **Target Persona:** CPO / Vegetable Oil Trader & Analyst (Bursa Malaysia Derivatives FCPO, Dalian RBD Palm Olein, FOB Malaysia/Indonesia physicals).
- **Core Problem:** Moisture deficits (<-25% vs. 5-yr normal or >14 consecutive dry days) cause inflorescence abortion and reduce FFB yields 6–9 months forward, whereas heavy rainfall (>=40 mm/day regional mean) causes immediate flooding, impassable estate roads, lower Oil Extraction Rates (OER), and harvesting delays. Single-city weather stations miss localized rainfall variance across large provinces.
- **Market Evidence:** Indonesia and Malaysia produce ~80–85% of global palm oil. Multi-year El Niño events (2006, 2009, 2015, 2019, 2023) and monsoon floods are primary catalysts for MPOB/GAPKI production surprises and CPO price volatility.

## 3. Differentiating Angle (Why Not a Generic Chatbot?)
- **10-Point Spatial Grid + Deterministic Math:** Standard LLMs hallucinate historical precipitation figures. SawitRain AI deterministically aggregates 10 plantation coordinates per region and computes exact 5-year and 2005–present anomalies before passing verified numbers to the AI.
- **Domain-Encoded Agronomic Reasoning:** Separates immediate harvesting/OER logistics risks from 6–9 month biological yield stress and incorporates the next 7-day forecast into a structured Desk Risk (Severity Score, Immediate Logistics Impact, Lagged Yield Outlook, Key Watchpoints)

## 4. 1-Page PRD Scope
Product Name: SawitRain AI — Palm Oil Rainfall Anomaly & Yield-Risk Agent, Malaysia and Indonesia

Objective: Enable commodity traders and analysts to evaluate historical rainfall anomalies across core Malaysian and Indonesian palm-oil regions against a 5-year baseline and receive an instant, AI-generated agronomic supply-risk assessment.


- **Regions Covered (9 Regions × 10 Points):** 

Indonesia: Riau, North Sumatra, South Sumatra, Central Kalimantan, East Kalimantan, South Kalimantan. 

Malaysia: Sabah, Sarawak, Peninsular (Johor, Pahang, Selangor).
- **Core Features:** Region & custom date selector (2005–present), 5-yr & 22-yr baseline comparison chart, El Niño analog overlay, CSV export, and structured AI Desk Risk Memo via OpenRouter.
Coordinates within the regions are pre-configured.

Core User Flow & Functional Requirements (MVP):
1. Region & Date Range Selector: User selects one (or compares multiple) palm-growing region(s) and defines a custom Start Date and End Date (e.g., last 30 days, 60 days, or a specific monsoon window).

2. Historical Baseline Engine: System queries Open-Meteo for the selected period and the exact same calendar window across the prior 5 years, computing total rainfall (mm), 5-year average (mm), % anomaly, and max consecutive dry days (<1mm).

3. Visual Comparison Chart: Interactive chart comparing current period cumulative/daily rainfall against the 5-year historical average band.

4. Agentic Agronomic Assessment: User triggers "Analyze Supply Impact" (or it auto-runs). The AI agent evaluates the quantitative metrics against palm-oil moisture thresholds and generates a structured JSON/UI brief covering: Anomaly Classification, Immediate Harvesting/Logistics Risk, 6–9 Month FFB Yield Impact, and Trading Desk Takeaway.

Non-Functional & Grading Requirements:
Clean, responsive Next.js + Tailwind web UI accessible in incognito mode without mandatory login walls.   Strict input validation (preventing invalid future dates or inverted date ranges) and server-side API keys (no hardcoded secrets).   Unit-tested baseline calculation and anomaly classification engine (minimum 3 unit tests).   