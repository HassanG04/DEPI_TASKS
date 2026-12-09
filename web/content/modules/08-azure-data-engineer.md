---
title: Microsoft Azure Data Engineer Associate
order: 8
phase: cloud
status: completed
icon: cloud
summary: Azure's data platform, covering storage, integration, analytics, Azure SQL and secure, identity-based access.
skills:
  - Azure Data Lake Storage Gen2 and storage design
  - Azure Data Factory pipelines and integration runtimes
  - Azure Synapse Analytics and Databricks concepts
  - Azure SQL Database provisioning and security
  - Managed identities instead of stored passwords
  - Monitoring, cost and governance basics
tools: [Azure SQL, Azure App Service, Data Factory, Synapse, Databricks, ADLS Gen2]
evidence:
  - label: NVIP running on Azure App Service + Azure SQL
    href: /capstone#stack
    maturity: production
    note: The app reaches SQL through managed identity, with no database password in configuration.
capstone: The capstone is live on Azure App Service, reading its catalog from Azure SQL through a managed identity.
---

This module followed the Microsoft Azure Data Engineer Associate curriculum: designing storage in Data Lake Gen2, building ingestion with Data Factory, analysing with Synapse and Databricks, and securing everything with Azure AD identities.

The idea that shaped the capstone most was **identity-based access**. NVIP's App Service connects to Azure SQL with a managed identity, so no database password exists in code, configuration or CI secrets. Transient login failures get bounded retries, and diagnostics expose only safe error codes.
