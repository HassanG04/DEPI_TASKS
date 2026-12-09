---
title: Intro to Data Engineering
order: 2
phase: foundations
status: completed
icon: layers
summary: The data engineer's role, the data lifecycle, and the architectural vocabulary of lakes, warehouses and pipelines.
skills:
  - Data lifecycle from source to consumer
  - Batch vs. streaming processing
  - OLTP vs. OLAP workloads
  - ETL vs. ELT patterns
  - Data lakes, warehouses, lakehouses and Medallion layers
tools: [Architecture diagrams, CSV / JSON / Parquet, Data dictionaries]
evidence:
  - label: Supermarket Sales ETL, from notebook to pipeline
    href: /projects/supermarket-etl
    maturity: engineered
  - label: NVIP Bronze → Silver → Gold architecture
    href: /capstone#pipeline
    maturity: production
capstone: The capstone organizes every domain into Bronze, Silver and Gold layers, each with a named consumer.
---

This module set out the map for the rest of the track: where data comes from, how it moves, and who consumes it. Comparing transactional and analytical workloads, and batch and streaming ingestion, showed why one storage design can't serve every purpose.

The **Medallion architecture** was the idea I used most later on. Raw data is preserved with provenance (Bronze), validated and standardized (Silver), then shaped for a specific consumer (Gold).
