---
title: Data Pipelines
order: 6
phase: pipelines
status: completed
icon: workflow
summary: Designing repeatable, validated pipelines with schema boundaries, reject handling, idempotent outputs and lineage.
skills:
  - Ingest → validate → transform → publish stages
  - Schema contracts at the source boundary
  - Rejected-record handling instead of silent drops
  - Idempotent, re-runnable outputs
  - Reconciliation checks and run metrics
  - Lineage and provenance across layers
tools: [Python, pandas, PyArrow, GitHub Actions, JSON manifests]
evidence:
  - label: Supermarket Sales ETL, 1,014 rows in, 959 accepted, 55 rejected
    href: /projects/supermarket-etl
    maturity: engineered
  - label: NVIP light-curve Medallion flow with per-star lineage
    href: /capstone#pipeline
    maturity: production
capstone: I built the capstone's light-curve flow, from MAST acquisition to a Bronze inventory, Silver reconciliation and transit-masked Gold views with train-only scaling.
---

A pipeline is more than a script that runs once. This module was about making data movement **repeatable and trustworthy**: validate the schema at the boundary, route bad rows to a rejects output with a reason, write outputs that can be safely re-run, and reconcile totals so a silent error shows up as a failed check.

I applied all of it to the supermarket pipeline. On the capstone, I applied it at a larger scale: thousands of stars tracked from acquisition to Gold with recorded lineage.
