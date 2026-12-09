<p align="center">
  <img src="public/images/depi.png" alt="Digital Egypt Pioneers Initiative logo" width="140">
</p>

# DEPI · Microsoft Data Engineering (Track Complete)

An evidence-based showcase documenting Hassan Gebril's completed **Digital Egypt Pioneers Initiative (DEPI)** Microsoft Data Engineering track (Round 5 · `ALX5_AIS5_S1`): ten curriculum modules, engineered Python/SQL artifacts, and the **NVIP (NASA Visual Intelligence Platform)** Azure capstone.

<p align="center">
  <a href="https://depi-tasks-pi.vercel.app/">Live website</a> ·
  <a href="https://ai-in-space.azurewebsites.net/">Capstone (NVIP)</a> ·
  <a href="https://github.com/HassanG04/DEPI_TASKS">DEPI repo</a> ·
  <a href="https://github.com/HassanG04/AI_in_Space">Capstone repo</a>
</p>

## Completed track (11 / 11 milestones)

| Phase | Modules | Evidence |
|---|---|---|
| **01 · Foundations** | Prompt Engineering · Intro to Data Engineering · Programming Essentials | `learning/python/python_foundations.ipynb`, NVIP evidence-checked RAG |
| **02 · Data Core** | SQL & Database Management · Advanced Python for Data Engineering | `learning/sql/banking_queries.sql`, `learning/advanced-python/weather_etl.ipynb`, `src/supermarket_etl/` |
| **03 · Pipelines at Scale** | Data Pipelines · Big Data Processing | Validated Supermarket ETL (1,014 rows), NVIP Bronze → Silver → Gold Medallion (13M+ cadence rows) |
| **04 · Cloud & Production** | Microsoft Azure Data Engineer Associate · Deployment · AI for Data Engineers | NVIP on Azure App Service + Azure SQL (managed identity), GitHub Actions CI/CD, ONNX Runtime + RAG |
| **05 · Capstone** | NVIP · NASA Visual Intelligence Platform | [ai-in-space.azurewebsites.net](https://ai-in-space.azurewebsites.net/) |

## Website architecture

Built with **Astro** (`srcDir: './web'`, keeping `./src` free for the Python ETL package), typed content collections (`web/content.config.ts`), self-hosted variable fonts, a purple + black / purple + white design system, and GSAP + ScrollTrigger animations with full `prefers-reduced-motion` support.

```mermaid
flowchart LR
    A[Markdown content<br/>web/content/] --> B[Astro static build<br/>srcDir: ./web]
    C[Curated evidence<br/>learning/ & src/] -->|sync-evidence.mjs| B
    D[Capstone assets<br/>public/capstone/] --> B
    B --> E[dist/ static output]
    E --> F[Vercel]
```

## Run the website locally

```bash
npm install
npm run dev       # http://localhost:4321
npm run check     # Astro + TypeScript checks
npm run build     # syncs evidence and builds dist/
npm run preview   # preview built dist/
```

## Run the Python ETL and tests

Build the website first so `tests/test_site.py` can validate `dist/`:

```bash
npm run build
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
python -m pip install -e ".[dev]"
pytest -q
ruff check src tests
ruff format --check src tests
supermarket-etl --output-dir out/
```

On the committed supermarket teaching dataset, the pipeline processes 1,014 rows: 959 accepted, 55 rejected with explicit reasons, 14 duplicate invoices caught, 24 unit prices reconstructed, and zero revenue-reconciliation failures.

## Weather notebook security

The cleaned weather notebook reads its key from the environment (`OPENWEATHER_API_KEY`) and contains no embedded API keys or classroom SQL passwords. See `.env.example`.

## Vercel deployment

Production: **[depi-tasks-pi.vercel.app](https://depi-tasks-pi.vercel.app/)**

`vercel.json` configures Astro (`npm run build` → `dist`), clean URLs, immutable caching for `/_astro/*`, and security headers including a Content-Security-Policy.

```bash
npx vercel deploy          # preview
npx vercel deploy --prod   # production after browser verification
```

## Repository map

```text
web/                            Astro source (pages, components, layouts, content, styles, scripts)
public/                         Static assets (capstone diagrams, favicon, OG image, synced evidence)
scripts/                        sync-evidence.mjs and generate-og.mjs
learning/                       Curated, secret-free DEPI coursework artifacts
assignment panda/               Original supermarket assignment
src/supermarket_etl/            Reusable validated Python ETL package
tests/                          ETL unit tests and built-site structural/link checks
astro.config.mjs                Astro configuration (srcDir: './web', static output, sitemap)
vercel.json                     Vercel Astro build and security headers
```
