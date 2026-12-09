---
title: Big Data Processing
order: 7
phase: pipelines
status: completed
icon: cpu
summary: Distributed-processing concepts, Apache Spark, and columnar formats for datasets that outgrow a single in-memory DataFrame.
skills:
  - Distributed processing and partitioning
  - Spark DataFrames, transformations vs. actions, lazy evaluation
  - Columnar storage with Parquet
  - Memory-aware, chunked processing
  - Choosing the right engine for the data size
tools: [Apache Spark, PySpark, Parquet, PyArrow]
evidence:
  - label: NVIP light curves, 13,064,237 cadence rows in Parquet
    href: /capstone#pipeline
    maturity: production
    note: Processed with PyArrow and pandas. At this size, a single node was the right engine.
capstone: The capstone's photometry archive holds more than 13 million cadence rows in Parquet.
---

This module covered processing data that doesn't fit comfortably in one machine's memory. Topics included how Spark splits work into partitions, why transformations stay lazy until an action runs, and why columnar formats like Parquet make analytical reads cheaper.

It also covered the judgement call: **use the simplest engine that fits the data**. For the capstone's photometry archive, columnar Parquet with PyArrow was enough, and I kept the Spark design patterns (partitioned, re-runnable, schema-checked) without the cluster overhead.
