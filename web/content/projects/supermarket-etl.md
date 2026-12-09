---
title: Supermarket Sales ETL
order: 1
kicker: [Data pipelines, pandas, pytest]
summary: A notebook analysis rebuilt as a repeatable pipeline. It validates the source schema, normalizes values, rejects invalid rows with reasons, reconciles financial fields, and writes clean analytical outputs.
maturity: engineered
flow: [CSV source, Schema check, Validate, Transform, Reconcile, Publish]
metrics:
  - { value: '1,014', label: input rows }
  - { value: '959', label: accepted }
  - { value: '55', label: rejected with reasons }
  - { value: '0', label: reconciliation failures }
links:
  - { label: Engineered pipeline (pipeline.py), href: /evidence/supermarket_etl/pipeline.py }
  - { label: Command-line entry point, href: /evidence/supermarket_etl/cli.py }
  - { label: Unit tests, href: /evidence/supermarket_etl/test_pipeline.py }
  - { label: Original notebook, href: /evidence/pandas/supermarket_assignment.ipynb }
code:
  file: terminal
  lang: bash
  body: |
    $ pip install -e ".[dev]"
    $ supermarket-etl --output-dir out/
    ✓ 1,014 rows read
    ✓ 959 accepted · 55 rejected
    ✓ 14 duplicate invoices removed
    ✓ 24 unit prices reconstructed
    ✓ 0 revenue reconciliation failures
    $ pytest -q
---

## From notebook to package

The original pandas assignment profiled supermarket transactions, fixed types and categories, handled missing values and duplicates, derived date features and answered business questions. It worked, but only as a top-to-bottom notebook.

The engineered version splits that work into explicit stages:

1. **Ingest:** read the CSV against an expected schema boundary.
2. **Validate:** check types and ranges, and detect duplicate invoices. Invalid rows go to a rejects file with a reason instead of being dropped silently.
3. **Transform:** normalize categories, enrich with date features, and reconstruct unit prices where they can be derived.
4. **Reconcile:** confirm that quantity × unit price agrees with recorded revenue.
5. **Publish:** write clean data, rejects and run metrics. Re-running the pipeline produces the same outputs (idempotent).

The package installs a `supermarket-etl` command, has unit tests, and is checked with `ruff` and `pytest` in CI.

> Metrics are measured on the committed teaching dataset, not production traffic.
