---
title: Egypt Weather ETL
order: 2
kicker: [Advanced Python, API ingestion]
summary: Calls OpenWeatherMap for ten Egyptian cities, normalizes nested JSON into a DataFrame, maps cities to regions, derives temperature and humidity categories, and timestamps ingestion.
maturity: practice
flow: [OpenWeatherMap, requests, JSON → DataFrame, Enrich, Validate]
links:
  - { label: Secret-free notebook, href: /evidence/advanced-python/weather_etl.ipynb }
code:
  file: weather_record.json
  lang: json
  body: |
    {
      "city": "Cairo",
      "region": "Greater Cairo",
      "temperature_c": 27.4,
      "humidity_pct": 48,
      "temperature_category": "Mild",
      "ingested_at": "2026-12-09T02:00:00Z"
    }
---

## What it does

The notebook requests current conditions for ten Egyptian cities, flattens the nested API response into tabular records, and adds geographic regions plus temperature and humidity categories, each with an ingestion timestamp.

## Security fix

The original classroom notebook embedded an API key. The published version reads `OPENWEATHER_API_KEY` from the environment, and neither the key nor the classroom SQL credentials are in this repository.

## Scope

This shows current-condition ingestion. It doesn't train a forecasting model, and it isn't presented as one.
