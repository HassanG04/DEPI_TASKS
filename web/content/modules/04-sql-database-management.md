---
title: SQL & Database Management
order: 4
phase: core
status: completed
icon: database
summary: Relational modelling and T-SQL on SQL Server, from joins to CTEs, window functions and reusable database logic.
skills:
  - Entity-relationship modelling and normalization
  - Joins, filtering, grouping and subqueries
  - Common table expressions and RANK() windows
  - Scalar and table-valued functions
  - String, NULL, date and conversion functions
  - Views, stored procedures and transactions
tools: [SQL Server, T-SQL, SSMS, draw.io ERDs]
evidence:
  - label: Banking SQL practice
    href: /projects/banking-sql
    maturity: practice
  - label: NVIP scientific and account schemas on Azure SQL
    href: /capstone#stack
    maturity: production
    note: Domain tables, three scientific views, a checksum-keyed serving catalog and SQL-enforced sessions.
capstone: The capstone's catalog loader validates keys before a transaction, then re-reads the stored release to confirm an exact match.
---

This module moved from simple selects to **database logic you can reuse**. Working with a classroom banking schema, I ranked balances with a CTE and `RANK()` (which keeps ties), packaged common queries as scalar and table-valued functions, and practised the text, NULL and date handling that real data needs.

Designing ERDs before writing DDL became a habit. In the capstone, the same habit produced separate scientific, identity and research schemas, with access rules enforced by stored procedures.
