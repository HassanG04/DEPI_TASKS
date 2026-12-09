---
title: Advanced Python for Data Engineering
order: 5
phase: core
status: completed
icon: python
summary: Python for real data work, covering REST APIs, pandas, data quality, web scraping, Flask, packaging and tests.
skills:
  - REST API requests, error handling and JSON parsing
  - pandas profiling, cleaning and feature engineering
  - Browser automation with Selenium
  - Flask routes, templates and static assets
  - Packaging, CLIs and pytest
  - Keeping secrets out of code with environment variables
tools: [requests, pandas, Selenium, Flask, pytest, ruff]
evidence:
  - label: Egypt Weather ETL notebook
    href: /projects/weather-etl
    maturity: practice
  - label: Supermarket pandas assignment
    href: /evidence/pandas/supermarket_assignment.ipynb
    maturity: coursework
  - label: Flask introduction exercise
    href: /evidence/flask/flask_intro.ipynb
    maturity: coursework
  - label: Supermarket ETL package with tests
    href: /projects/supermarket-etl
    maturity: engineered
capstone: The capstone backend, catalog loaders and data validators are all advanced Python.
---

This is where Python became a data tool. I called OpenWeatherMap for ten Egyptian cities and normalized the nested JSON into a DataFrame. I profiled and cleaned a supermarket transactions dataset, scraped paginated listings with Selenium, and served pages with Flask.

The most important lesson was **moving from notebook to package**. I rebuilt the supermarket analysis as an installable module with a CLI, explicit data-quality rules, unit tests and CI. Along the way I removed every embedded credential in favour of environment variables.
